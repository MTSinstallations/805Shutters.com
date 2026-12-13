import type { SupabaseClient } from "@supabase/supabase-js";
import {
  exactCents,
  isPlainObject,
  mergeJsonPatch,
  type MercuryTransactionEvent,
} from "@/lib/finance/mercury";
import { bankerWakeFromTransaction, type BankerWakePayload } from "@/lib/finance/mercury-banker-wake";
import { matchBankCredit } from "./mercury-credit-matching";

const LEASE_MS = 120_000;
const MATCH_STATUSES = new Set(["unmatched", "matched", "needs_review", "reversed"]);
const ALERT_STATUSES = new Set(["needs_review", "reversed"]);

export type MercuryApplyResult =
  | { ok: true; duplicate?: boolean; wake: BankerWakePayload | null }
  | { ok: false; status: 503; message: string };

type MatchStatus = "unmatched" | "matched" | "needs_review" | "reversed";

type CreditRow = {
  id?: string;
  amount?: unknown;
  raw?: unknown;
  match_status?: unknown;
  matched_quote_id?: unknown;
  matched_payment_id?: unknown;
  matched_at?: unknown;
  owner_alerted_for?: unknown;
};

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function matchStatus(value: unknown): MatchStatus {
  return typeof value === "string" && MATCH_STATUSES.has(value) ? (value as MatchStatus) : "unmatched";
}

function alertStatus(value: unknown): "needs_review" | "reversed" | null {
  return typeof value === "string" && ALERT_STATUSES.has(value) ? (value as "needs_review" | "reversed") : null;
}

async function loadEvent(db: SupabaseClient, id: string) {
  const result = await db.from("crm_mercury_events").select("id,processed_at,lease_until").eq("id", id).maybeSingle();
  if (result.error) throw new Error("Event lookup failed.");
  return isPlainObject(result.data) ? result.data : null;
}

function leaseActive(until: unknown, now: number): boolean {
  if (typeof until !== "string" || !until) return false;
  const time = Date.parse(until);
  return Number.isFinite(time) && time > now;
}

async function claimEvent(db: SupabaseClient, event: MercuryTransactionEvent): Promise<"owned" | "duplicate" | "busy"> {
  const now = Date.now();
  const existing = await loadEvent(db, event.id);
  if (existing?.processed_at) return "duplicate";
  const leaseUntil = new Date(now + LEASE_MS).toISOString();
  if (!existing) {
    const inserted = await db.from("crm_mercury_events").insert({
      id: event.id,
      event_type: event.type,
      resource_id: event.resourceId,
      lease_until: leaseUntil,
    });
    if (!inserted.error) return "owned";
    if (inserted.error.code !== "23505") throw new Error("Event could not be recorded.");
    return "busy";
  }
  if (leaseActive(existing.lease_until, now)) return "busy";
  const claim = await db
    .from("crm_mercury_events")
    .update({ lease_until: leaseUntil })
    .eq("id", event.id)
    .is("processed_at", null)
    .select("id");
  if (claim.error) throw new Error("Event could not be claimed.");
  return Array.isArray(claim.data) && claim.data.length > 0 ? "owned" : "busy";
}

async function releaseLease(db: SupabaseClient, eventId: string) {
  await db.from("crm_mercury_events").update({ lease_until: null }).eq("id", eventId).is("processed_at", null).select("id");
}

async function markProcessed(db: SupabaseClient, eventId: string, wake: BankerWakePayload | null) {
  const saved = await db
    .from("crm_mercury_events")
    .update({ processed_at: new Date().toISOString(), lease_until: null, wake_status: wake ? "pending" : "not_applicable" })
    .eq("id", eventId)
    .select("id");
  if (saved.error) throw new Error("Event could not be completed.");
}

export async function recordMercuryWakeDelivery(db: SupabaseClient, eventId: string,
  status: "accepted" | "failed" | "unconfigured", httpStatus: number | null = null) {
  const result = await db.from("crm_mercury_events").update({ wake_status: status,
    wake_http_status: httpStatus, wake_attempted_at: new Date().toISOString() }).eq("id", eventId).select("id");
  if (result.error || !result.data?.length) throw new Error("Mercury wake delivery evidence could not be saved.");
}

/** Store both directions. Outgoing ACH status 'sent' does not mean MTS received it. */
async function persistTransaction(db: SupabaseClient, event: MercuryTransactionEvent, creditRaw: unknown) {
  const previous = await db.from("crm_mercury_transactions").select("raw").eq("id", event.resourceId).maybeSingle();
  if (previous.error) throw new Error("Mercury transaction lookup failed.");
  const merged = mergeJsonPatch(mergeJsonPatch(creditRaw, previous.data?.raw ?? {}), event.mergePatch);
  // Keep only needed evidence; never copy bank-account/routing numbers or attachments.
  const raw = Object.fromEntries(["amount", "accountId", "status", "counterpartyName", "note", "postedAt", "createdAt", "kind", "bankDescription", "externalMemo"]
    .filter(key => key in merged).map(key => [key, merged[key]]));
  const cents = exactCents(raw.amount);
  const result = await db.from("crm_mercury_transactions").upsert({
    id: event.resourceId, account_id: text(raw.accountId), amount: cents === null ? null : cents / 100,
    status: text(raw.status), counterparty_name: text(raw.counterpartyName), note: text(raw.note),
    posted_at: text(raw.postedAt), kind: text(raw.kind), raw, last_event_id: event.id,
    updated_at: new Date().toISOString(),
  }, { onConflict: "id" });
  if (result.error) throw new Error("Mercury transaction evidence could not be saved.");
  return merged;
}

async function loadCredit(db: SupabaseClient, transactionId: string): Promise<CreditRow | null> {
  const result = await db
    .from("crm_bank_credits")
    .select("id,amount,raw,match_status,matched_quote_id,matched_payment_id,matched_at,owner_alerted_for")
    .eq("mercury_transaction_id", transactionId)
    .maybeSingle();
  if (result.error) throw new Error("Bank credit lookup failed.");
  return isPlainObject(result.data) ? (result.data as CreditRow) : null;
}

/** Best effort: a failed link leaves the credit unmatched and never blocks the webhook. */
async function linkCreditToSource(db: SupabaseClient, transactionId: string) {
  try {
    const row = await db.from("crm_bank_credits")
      .select("id,mercury_transaction_id,amount,posted_at,created_at,match_status,raw")
      .eq("mercury_transaction_id", transactionId).maybeSingle();
    if (row.error || !isPlainObject(row.data)) return;
    await matchBankCredit(db, row.data as Parameters<typeof matchBankCredit>[1]);
  } catch {
    console.error("Mercury credit could not be linked to its source.");
  }
}

/**
 * Persist the Mercury event and bank credit. This does not insert or update
 * crm_quote_bookkeeping_payments and does not send owner or staff texts.
 * CRM Writer records the check through email intake.
 */
async function applyDeposit(db: SupabaseClient, event: MercuryTransactionEvent): Promise<BankerWakePayload | null> {
  const existing = await loadCredit(db, event.resourceId);
  const raw = await persistTransaction(db, event, existing?.raw);
  const patchCents = exactCents(raw.amount);
  const storedCents = exactCents(existing?.amount);
  const creditCents = patchCents !== null && patchCents > 0 ? patchCents : storedCents;
  if (creditCents === null || creditCents <= 0) return null;

  const status = text(raw.status)?.toLowerCase() ?? null;
  const kind = text(raw.kind);
  const counterparty = text(raw.counterpartyName);
  const postedAt = text(raw.postedAt);
  const createdAt = text(raw.createdAt);
  const saved = await db.from("crm_bank_credits").upsert(
    {
      ...(existing?.id ? { id: existing.id } : {}),
      mercury_transaction_id: event.resourceId,
      account_id: text(raw.accountId),
      amount: creditCents / 100,
      posted_at: postedAt,
      created_at_mercury: createdAt,
      status,
      counterparty_name: counterparty,
      kind,
      last_event_id: event.id,
      raw,
      match_status: matchStatus(existing?.match_status),
      matched_quote_id: text(existing?.matched_quote_id),
      matched_payment_id: text(existing?.matched_payment_id),
      matched_at: text(existing?.matched_at),
      owner_alerted_for: alertStatus(existing?.owner_alerted_for),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "mercury_transaction_id" },
  );
  if (saved.error) throw new Error("Bank credit could not be saved.");
  await linkCreditToSource(db, event.resourceId);
  return bankerWakeFromTransaction(event, raw);
}

export async function applyMercuryDepositEvent(
  db: SupabaseClient,
  event: MercuryTransactionEvent,
): Promise<MercuryApplyResult> {
  let owned = false;
  try {
    const claim = await claimEvent(db, event);
    if (claim === "duplicate") return { ok: true, duplicate: true, wake: null };
    if (claim === "busy") return { ok: false, status: 503, message: "Retry required." };
    owned = true;
    const wake = await applyDeposit(db, event);
    await markProcessed(db, event.id, wake);
    return { ok: true, wake };
  } catch {
    if (owned) await releaseLease(db, event.id).catch(() => undefined);
    console.error("Mercury deposit event needs retry.");
    return { ok: false, status: 503, message: "Retry required." };
  }
}
