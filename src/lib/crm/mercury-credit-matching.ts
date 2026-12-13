import type { SupabaseClient } from "@supabase/supabase-js";
import { exactCents, isPlainObject } from "@/lib/finance/mercury";

/**
 * Links an incoming Mercury credit to the money it came from, so a job's
 * close-out can confirm that the customer's payment actually landed.
 *
 * - A Stripe payout ("STRIPE; TRANSFER; ...") is linked to the one paid live
 *   payout with the same amount, through match_stripe_bank.
 * - A check deposit ("Check Deposit From NAME") is linked to the one recorded
 *   check payment with the same amount near that date.
 *
 * Evidence only: this never writes a payment, moves money or texts anyone.
 * Anything that is not an exact, single match is left for review.
 */

export const AUTO_MATCH_ACTOR = "mercury-webhook@805shutters.com";
const DAY_MS = 86_400_000;
const PAYOUT_WINDOW_DAYS = { before: 1, after: 5 };
const CHECK_WINDOW_DAYS = { before: 7, after: 30 };

export type BankCreditKind = "stripe_payout" | "check_deposit" | "internal" | "other";

export function classifyBankCredit(description: unknown): { kind: BankCreditKind; payer: string | null } {
  const text = typeof description === "string" ? description.trim() : "";
  if (/^STRIPE;\s*TRANSFER;/i.test(text)) return { kind: "stripe_payout", payer: null };
  const check = /^Check Deposit From\s+(.+)$/i.exec(text);
  if (check) return { kind: "check_deposit", payer: check[1].trim() || null };
  if (/internal transfer|between your mercury accounts|percentage-based rule/i.test(text)) return { kind: "internal", payer: null };
  return { kind: "other", payer: null };
}

export type PayoutCandidate = {
  account_id: string;
  id: string;
  amount_cents: number;
  status: string;
  currency: string;
  arrival_date: number | null; // unix seconds
  already_matched: boolean;
};

function dayDiff(fromMs: number, toMs: number) {
  return (toMs - fromMs) / DAY_MS;
}

/** The single payout that equals the credit and arrived near its posting date. */
export function pickStripePayout(creditCents: number, postedAtMs: number, payouts: PayoutCandidate[]) {
  const hits = payouts.filter((p) => {
    if (p.already_matched || p.status !== "paid" || p.currency !== "usd" || p.amount_cents !== creditCents) return false;
    if (p.arrival_date === null) return false;
    const diff = dayDiff(p.arrival_date * 1000, postedAtMs);
    return diff >= -PAYOUT_WINDOW_DAYS.before && diff <= PAYOUT_WINDOW_DAYS.after;
  });
  if (hits.length === 1) return { status: "matched" as const, payout: hits[0] };
  return { status: hits.length ? ("needs_review" as const) : ("unmatched" as const), payout: null };
}

export type CheckCandidate = {
  id: string;
  quote_id: string | null;
  amount: number;
  paid_at: string | null;
  customer_name: string | null;
  already_claimed: boolean;
};

function nameTokens(value: string | null) {
  return new Set(
    (value || "")
      .toLowerCase()
      .replace(/[^a-z\s']/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3),
  );
}

function namesAgree(payer: string | null, customer: string | null) {
  if (!payer || !customer) return false;
  const a = nameTokens(payer);
  for (const token of nameTokens(customer)) if (a.has(token)) return true;
  return false;
}

/** The single recorded check payment with the same amount near the deposit date. */
export function pickCheckPayment(
  creditCents: number,
  postedAtMs: number,
  payer: string | null,
  payments: CheckCandidate[],
) {
  const inWindow = payments.filter((p) => {
    if (p.already_claimed || exactCents(p.amount) !== creditCents) return false;
    const paid = p.paid_at ? Date.parse(`${p.paid_at.slice(0, 10)}T12:00:00-08:00`) : NaN;
    if (!Number.isFinite(paid)) return false;
    const diff = dayDiff(paid, postedAtMs);
    return diff >= -CHECK_WINDOW_DAYS.before && diff <= CHECK_WINDOW_DAYS.after;
  });
  if (!inWindow.length) return { status: "unmatched" as const, payment: null };
  // With a payer name on the deposit, the customer's name must agree.
  const pool = payer ? inWindow.filter((p) => namesAgree(payer, p.customer_name)) : inWindow;
  if (pool.length === 1) return { status: "matched" as const, payment: pool[0] };
  return { status: "needs_review" as const, payment: null };
}

function pacificDate(ms: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
}

type CreditForMatch = {
  id: string;
  mercury_transaction_id: string;
  amount: unknown;
  posted_at: string | null;
  created_at?: string | null;
  match_status: string;
  raw: unknown;
};

async function saveMatch(db: SupabaseClient, creditId: string, status: "matched" | "needs_review",
  quoteId: string | null = null, paymentId: string | null = null) {
  const result = await db
    .from("crm_bank_credits")
    .update({ match_status: status, matched_quote_id: quoteId, matched_payment_id: paymentId,
      matched_at: status === "matched" ? new Date().toISOString() : null })
    .eq("id", creditId)
    .eq("match_status", "unmatched")
    .select("id");
  if (result.error) throw new Error("Bank credit match could not be saved.");
}

/** Match one stored credit. Only an unmatched credit is ever changed. */
export async function matchBankCredit(db: SupabaseClient, credit: CreditForMatch): Promise<"matched" | "needs_review" | "unmatched" | "skipped"> {
  if (credit.match_status !== "unmatched") return "skipped";
  const cents = exactCents(credit.amount);
  const raw = isPlainObject(credit.raw) ? credit.raw : {};
  const postedAt = Date.parse(credit.posted_at || credit.created_at || "");
  if (cents === null || cents <= 0 || !Number.isFinite(postedAt)) return "skipped";
  const { kind, payer } = classifyBankCredit(raw.bankDescription);

  if (kind === "stripe_payout") {
    const [objects, matches] = await Promise.all([
      db.from("crm_stripe_objects").select("account_id,id,amount_cents,status,currency,details")
        .eq("kind", "payout").eq("livemode", true).eq("amount_cents", cents),
      db.from("crm_stripe_bank_matches").select("account_id,payout_id,bank_transaction_id"),
    ]);
    if (objects.error || matches.error) throw new Error("Stripe payout evidence is unavailable.");
    if ((matches.data || []).some((m) => m.bank_transaction_id === credit.mercury_transaction_id)) {
      // Already linked by hand: bring the credit row in line.
      await saveMatch(db, credit.id, "matched");
      return "matched";
    }
    const matched = new Set((matches.data || []).map((m) => `${m.account_id}:${m.payout_id}`));
    const payouts: PayoutCandidate[] = (objects.data || []).map((o) => {
      const details = isPlainObject(o.details) ? o.details : {};
      const arrival = Number(details.arrival_date);
      return { account_id: o.account_id, id: o.id, amount_cents: Number(o.amount_cents), status: o.status,
        currency: o.currency, arrival_date: Number.isFinite(arrival) ? arrival : null,
        already_matched: matched.has(`${o.account_id}:${o.id}`) };
    });
    const pick = pickStripePayout(cents, postedAt, payouts);
    if (pick.status === "matched" && pick.payout) {
      const rpc = await db.rpc("match_stripe_bank", {
        p_account: pick.payout.account_id, p_payout: pick.payout.id, p_transaction: credit.mercury_transaction_id,
        p_date: pacificDate(postedAt), p_amount: cents,
        p_evidence: "Automatic: Mercury Stripe transfer equals this paid payout and arrived within its window.",
        p_actor: AUTO_MATCH_ACTOR,
      });
      if (rpc.error) throw new Error("Stripe payout match was refused.");
      await saveMatch(db, credit.id, "matched");
      return "matched";
    }
    if (pick.status === "needs_review") await saveMatch(db, credit.id, "needs_review");
    return pick.status;
  }

  if (kind === "check_deposit") {
    const [payments, claimed] = await Promise.all([
      db.from("crm_quote_bookkeeping_payments").select("id,quote_id,amount,paid_at")
        .eq("payment_type", "check").eq("amount", cents / 100),
      db.from("crm_bank_credits").select("matched_payment_id").not("matched_payment_id", "is", null),
    ]);
    if (payments.error || claimed.error) throw new Error("Check payment evidence is unavailable.");
    const claimedIds = new Set((claimed.data || []).map((c) => c.matched_payment_id as string));
    const quoteIds = [...new Set((payments.data || []).map((p) => p.quote_id).filter(Boolean))] as string[];
    const quotes = quoteIds.length
      ? await db.from("crm_quotes").select("id,customer_name,customer_printed_name,customer_signature,customer_email").in("id", quoteIds)
      : { data: [], error: null };
    if (quotes.error) throw new Error("Quote names are unavailable.");
    const names = new Map((quotes.data || []).map((q) => {
      const parts = [q.customer_name, q.customer_printed_name, q.customer_signature,
        typeof q.customer_email === "string" ? q.customer_email.split("@")[0] : null].filter((v) => typeof v === "string" && v);
      return [q.id as string, parts.length ? parts.join(" ") : null];
    }));
    const candidates: CheckCandidate[] = (payments.data || []).map((p) => ({
      id: p.id, quote_id: p.quote_id, amount: Number(p.amount), paid_at: p.paid_at,
      customer_name: p.quote_id ? names.get(p.quote_id) ?? null : null, already_claimed: claimedIds.has(p.id),
    }));
    const pick = pickCheckPayment(cents, postedAt, payer, candidates);
    if (pick.status === "matched" && pick.payment) {
      await saveMatch(db, credit.id, "matched", pick.payment.quote_id, pick.payment.id);
      return "matched";
    }
    if (pick.status === "needs_review") await saveMatch(db, credit.id, "needs_review");
    return pick.status;
  }
  return "unmatched";
}

/** Run the matcher over every stored credit that is still unmatched. */
export async function matchUnmatchedBankCredits(db: SupabaseClient) {
  const rows = await db.from("crm_bank_credits")
    .select("id,mercury_transaction_id,amount,posted_at,created_at,match_status,raw")
    .eq("match_status", "unmatched").order("created_at");
  if (rows.error) throw new Error("Bank credits are unavailable.");
  const counts: Record<string, number> = {};
  for (const row of rows.data || []) {
    const result = await matchBankCredit(db, row as CreditForMatch);
    counts[result] = (counts[result] || 0) + 1;
  }
  return counts;
}
