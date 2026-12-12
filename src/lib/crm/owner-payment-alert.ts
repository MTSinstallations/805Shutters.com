import { OWNER_PHONE } from "@/lib/notify/owner-alert-routing";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isTwilioConfigured, sendSms } from "@/lib/notify/twilio";
import { toE164 } from "@/lib/notify/phone";

/** Mike's owner cell. Owner payment texts never use a number from the request. */
export const OWNER_PAYMENT_ALERT_TO = OWNER_PHONE;
export const MANUAL_OWNER_ALERT_CALLBACK =
  "https://www.805shutters.com/api/webhooks/twilio/owner-payment-alert/";
export const OWNER_PAYMENT_ALERT_TEST_CONFIRM = "SEND_ONE_OWNER_TEST";

const HAND_ENTERED_SOURCES = new Set(["", "payment_hub_cash", "payment_hub_check"]);
const PROCESSOR_META = ["stripe_payment_intent_id", "square_payment_id", "mercury_transaction_id"] as const;

export type OwnerPaymentMethod = "Stripe" | "Cash" | "Check" | "Test";

export type OwnerPaymentAlertGate =
  | { ok: true; to: typeof OWNER_PAYMENT_ALERT_TO }
  | { ok: false; status: "disabled" | "invalid_recipient" | "unconfigured" };

const clean = (value: unknown, max = 120) =>
  typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "";

export function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function centsFromDollars(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value * 100) : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
}

export function balanceCentsFromRecord(record: { balance_due?: unknown; meta?: unknown } | null | undefined): number | null {
  const meta = record && typeof record.meta === "object" && record.meta
    ? record.meta as { payment_progress?: { balanceDue?: unknown } }
    : null;
  const progress = centsFromDollars(meta?.payment_progress?.balanceDue);
  if (progress != null) return progress;
  return centsFromDollars(record?.balance_due);
}

export function buildOwnerPaymentAlertText(input: {
  method: OwnerPaymentMethod;
  amountCents: number;
  customer: string;
  reference: string;
  balanceCents: number | null;
  test?: boolean;
}) {
  const customer = clean(input.customer, 100) || "Not recorded";
  const reference = clean(input.reference, 40) || "Not recorded";
  const balance = input.balanceCents == null ? "Not recorded" : money(input.balanceCents);
  const headline = input.test
    ? "805 Shutters TEST owner payment alert. No charge. No customer was contacted."
    : `805 Shutters: ${input.method} payment received`;
  return [
    headline,
    `Customer: ${customer}`,
    `Ref: ${reference}`,
    `Amount: ${money(input.amountCents)}`,
    `Method: ${input.method}`,
    `Balance left: ${balance}`,
  ].join("\n");
}

export function ownerPaymentAlertGate(env: NodeJS.ProcessEnv = process.env): OwnerPaymentAlertGate {
  if (env.STRIPE_OWNER_ALERTS_ENABLED !== "true") return { ok: false, status: "disabled" };
  if (!isTwilioConfigured()) return { ok: false, status: "unconfigured" };
  const configured = toE164(env.STRIPE_PAYMENT_ALERT_TO);
  if (configured !== OWNER_PAYMENT_ALERT_TO) return { ok: false, status: "invalid_recipient" };
  return { ok: true, to: OWNER_PAYMENT_ALERT_TO };
}

export function isHandEnteredCashOrCheck(payment: {
  payment_type?: unknown;
  external_source?: unknown;
  meta?: unknown;
}) {
  const type = typeof payment.payment_type === "string" ? payment.payment_type.toLowerCase() : "";
  if (type !== "cash" && type !== "check") return false;
  const source = typeof payment.external_source === "string" ? payment.external_source.trim().toLowerCase() : "";
  if (!HAND_ENTERED_SOURCES.has(source)) return false;
  const meta = payment.meta && typeof payment.meta === "object" ? payment.meta as Record<string, unknown> : {};
  return !PROCESSOR_META.some((key) => key in meta);
}

function methodLabel(paymentType: string): "Cash" | "Check" {
  return paymentType.toLowerCase() === "check" ? "Check" : "Cash";
}

type AlertWrite = {
  status: string;
  body?: string;
  attempted_at?: string;
  provider_sid?: string | null;
  provider_status?: string | null;
  error?: string | null;
  delivered_at?: string;
};

async function claimAndSend(
  db: SupabaseClient,
  table: "crm_manual_payment_alerts",
  alertId: string,
  body: string,
  sender: typeof sendSms,
) {
  const claim = await db.from(table).update({
    status: "sending",
    body,
    attempted_at: new Date().toISOString(),
  } satisfies AlertWrite).eq("id", alertId).eq("status", "queued").select("id");
  if (claim.error) throw new Error("Owner payment alert could not be claimed.");
  if (!claim.data?.length) return { status: "already_handled" as const, attempted: 0 };
  const result = await sender({
    to: OWNER_PAYMENT_ALERT_TO,
    ownerAlert: true,
    body,
    statusCallback: `${MANUAL_OWNER_ALERT_CALLBACK}?alert=${encodeURIComponent(alertId)}`,
    timeoutMs: 10000,
  });
  const saved = await db.from(table).update({
    status: result.sent ? "accepted" : result.uncertain ? "unknown" : "failed",
    provider_sid: result.sid || null,
    provider_status: result.providerStatus || null,
    error: result.error || result.skipped || null,
  } satisfies AlertWrite).eq("id", alertId).eq("status", "sending");
  if (saved.error) throw new Error("Owner payment text was attempted; check Twilio before any resend.");
  return { status: result.sent ? "accepted" as const : result.uncertain ? "unknown" as const : "failed" as const, attempted: 1 };
}

export async function deliverManualOwnerPaymentAlert(
  db: SupabaseClient,
  paymentId: string,
  sender: typeof sendSms = sendSms,
) {
  const gate = ownerPaymentAlertGate();
  if (!gate.ok) return { status: gate.status, attempted: 0 };
  if (!/^[0-9a-f-]{36}$/i.test(paymentId)) return { status: "skipped" as const, attempted: 0 };
  const payment = await db.from("crm_quote_bookkeeping_payments")
    .select("id,quote_id,job_id,bookkeeping_entry_id,payment_type,amount,external_source,meta")
    .eq("id", paymentId)
    .maybeSingle();
  if (payment.error) throw new Error("Owner payment alert receipt unavailable.");
  if (!payment.data || !isHandEnteredCashOrCheck(payment.data)) return { status: "skipped" as const, attempted: 0 };

  const inserted = await db.from("crm_manual_payment_alerts").upsert(
    { payment_id: paymentId },
    { onConflict: "payment_id", ignoreDuplicates: true },
  );
  if (inserted.error) return { status: "unavailable" as const, attempted: 0 };
  const queued = await db.from("crm_manual_payment_alerts").select("id,status").eq("payment_id", paymentId).maybeSingle();
  if (queued.error) return { status: "unavailable" as const, attempted: 0 };
  if (!queued.data || queued.data.status !== "queued") return { status: "already_handled" as const, attempted: 0 };

  const quote = payment.data.quote_id
    ? await db.from("crm_quotes").select("quote_number,customer_name,balance_due,meta").eq("id", payment.data.quote_id).maybeSingle()
    : { data: null, error: null };
  if (quote.error) throw new Error("Owner payment alert quote unavailable.");
  const entry = !quote.data && payment.data.bookkeeping_entry_id
    ? await db.from("crm_quote_bookkeeping_entries").select("customer_name,meta").eq("id", payment.data.bookkeeping_entry_id).maybeSingle()
    : { data: null, error: null };
  if (entry.error) throw new Error("Owner payment alert ledger unavailable.");
  const job = !quote.data?.customer_name && payment.data.job_id
    ? await db.from("crm_jobs").select("customer_name").eq("id", payment.data.job_id).maybeSingle()
    : { data: null, error: null };
  if (job.error) throw new Error("Owner payment alert customer unavailable.");

  const amountCents = centsFromDollars(payment.data.amount);
  if (amountCents == null) throw new Error("Owner payment alert amount unavailable.");
  const body = buildOwnerPaymentAlertText({
    method: methodLabel(String(payment.data.payment_type)),
    amountCents,
    customer: quote.data?.customer_name || entry.data?.customer_name || job.data?.customer_name || "",
    reference: quote.data?.quote_number || "",
    balanceCents: balanceCentsFromRecord(quote.data) ?? balanceCentsFromRecord(entry.data),
  });
  return claimAndSend(db, "crm_manual_payment_alerts", queued.data.id, body, sender);
}

/** Best-effort text after a CRM receipt save. A text failure does not undo the receipt. */
export async function notifyHandEnteredOwnerPayment(
  db: SupabaseClient,
  payment: { id?: string | null; payment_type?: unknown; external_source?: unknown; meta?: unknown },
  sender: typeof sendSms = sendSms,
) {
  if (!isHandEnteredCashOrCheck(payment) || !payment.id) return { status: "skipped" as const, attempted: 0 };
  try {
    return await deliverManualOwnerPaymentAlert(db, payment.id, sender);
  } catch {
    console.error("Owner payment text needs review.");
    return { status: "needs_review" as const, attempted: 0 };
  }
}

export async function sendOwnerPaymentAlertSmoke(
  db: SupabaseClient,
  idempotencyKey: string,
  sender: typeof sendSms = sendSms,
) {
  const gate = ownerPaymentAlertGate();
  if (!gate.ok) return { status: gate.status, attempted: 0, sent: false };
  if (!/^mike-owner-alert-smoke-[a-z0-9-]{1,40}$/.test(idempotencyKey)) {
    return { status: "invalid_key" as const, attempted: 0, sent: false };
  }
  const body = buildOwnerPaymentAlertText({
    method: "Test",
    amountCents: 0,
    customer: "TEST",
    reference: "TEST",
    balanceCents: 0,
    test: true,
  });
  const inserted = await db.from("crm_owner_payment_alert_tests").insert({
    idempotency_key: idempotencyKey,
    body,
    status: "sending",
  }).select("idempotency_key");
  if (inserted.error?.code === "23505") return { status: "already_sent" as const, attempted: 0, sent: false };
  if (inserted.error || !inserted.data?.length) return { status: "unavailable" as const, attempted: 0, sent: false };
  if (gate.to !== OWNER_PAYMENT_ALERT_TO) return { status: "invalid_recipient" as const, attempted: 0, sent: false };
  const result = await sender({ to: OWNER_PAYMENT_ALERT_TO, ownerAlert: true, body, timeoutMs: 10000 });
  const saved = await db.from("crm_owner_payment_alert_tests").update({
    status: result.sent ? "accepted" : result.uncertain ? "unknown" : "failed",
    provider_sid: result.sid || null,
    error: result.error || result.skipped || null,
  }).eq("idempotency_key", idempotencyKey).eq("status", "sending");
  if (saved.error) return { status: "unknown" as const, attempted: 1, sent: Boolean(result.sent || result.uncertain) };
  return {
    status: result.sent ? "accepted" as const : result.uncertain ? "unknown" as const : "failed" as const,
    attempted: 1,
    sent: Boolean(result.sent),
  };
}
