import { ownerMessage } from "@/lib/notify/owner-receipt";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendSms } from "@/lib/notify/twilio";
import { stripeConfig } from "@/lib/finance/stripe";
import {
  balanceCentsFromRecord,
  buildOwnerPaymentAlertText,
  centsFromDollars,
  ownerPaymentAlertGate,
} from "@/lib/crm/owner-payment-alert";
export const STRIPE_OWNER_ALERT_CALLBACK =
  "https://www.805shutters.com/api/webhooks/twilio/stripe-payment-alert/";

export function buildStripePaymentAlert(input: {
  amountCents: number; purpose: string; name: string; phone?: string | null;
  address?: string | null; quoteNumber?: string | null; balanceCents?: number | null;
}) {
  return buildOwnerPaymentAlertText({
    method: "Stripe",
    amountCents: input.amountCents,
    customer: input.name,
    reference: input.quoteNumber || "",
    balanceCents: input.balanceCents ?? null,
  });
}

export async function deliverStripePaymentAlerts(
  db: SupabaseClient,
  sender: typeof sendSms = sendSms,
  options?: { paymentIntentId?: string },
) {
  const gate = ownerPaymentAlertGate();
  if (!gate.ok) return { status: gate.status === "unconfigured" ? "disabled" : gate.status, attempted: 0 };
  const config = stripeConfig();
  if (!config.livemode) return { status: "test_mode", attempted: 0 };
  // A missing id must not scan the queue. Older queued rows stay for Mike to review.
  if (!options?.paymentIntentId) return { status: "event_driven", attempted: 0 };
  const pending = await db
    .from("crm_stripe_alerts")
    .select("*")
    .eq("account_id", config.account)
    .eq("livemode", true)
    .eq("status", "queued")
    .eq("payment_intent_id", options.paymentIntentId)
    .order("created_at")
    .limit(1);
  if (pending.error) throw new Error("Stripe alert queue unavailable.");
  let attempted = 0;
  for (const alert of pending.data || []) {
    const request = await db
      .from("crm_stripe_requests")
      .select("job_id,quote_id,bookkeeping_entry_id,amount_cents,status,purpose,payment_intent_id")
      .eq("account_id", config.account)
      .eq("livemode", true)
      .eq("id", alert.request_id)
      .single();
    if (request.error) throw new Error("Stripe alert request unavailable.");
    if (request.data.status !== "paid" || request.data.payment_intent_id !== alert.payment_intent_id) continue;
    const job = await db
      .from("crm_jobs")
      .select("customer_name,phone,address")
      .eq("id", request.data.job_id)
      .single();
    if (job.error) throw new Error("Stripe alert customer unavailable.");
    const quote = request.data.quote_id
      ? await db.from("crm_quotes").select("quote_number,customer_name,balance_due,quote_total,meta")
        .eq("id", request.data.quote_id).eq("job_id", request.data.job_id).single()
      : { data: null, error: null };
    if (quote.error) throw new Error("Stripe alert quote unavailable.");
    const entry = !quote.data && request.data.bookkeeping_entry_id
      ? await db.from("crm_quote_bookkeeping_entries").select("customer_name,meta").eq("id", request.data.bookkeeping_entry_id).maybeSingle()
      : { data: null, error: null };
    if (entry.error) throw new Error("Stripe alert ledger unavailable.");
    const amountCents = centsFromDollars(Number(request.data.amount_cents) / 100);
    if (amountCents == null) throw new Error("Stripe alert amount unavailable.");
    const payment = {
      amountCents, purpose: request.data.purpose,
      name: quote.data?.customer_name || entry.data?.customer_name || job.data.customer_name,
      quoteNumber: quote.data?.quote_number,
      balanceCents: balanceCentsFromRecord(quote.data) ?? balanceCentsFromRecord(entry.data),
    };
    const body = buildStripePaymentAlert(payment);
    const claim = await db
      .from("crm_stripe_alerts")
      .update({
        status: "sending",
        body,
        attempted_at: new Date().toISOString(),
      })
      .eq("id", alert.id)
      .eq("status", "queued")
      .select("id");
    if (claim.error) throw new Error("Stripe alert could not be claimed.");
    if (!claim.data?.length) continue;
    attempted++;
    // A thrown/ambiguous send stays held. Never automatically resubmit it.
    const result = await sender({
      to: gate.to,
      ownerAlert: true,
      ...ownerMessage(gate.to, body, {
        kind: "stripe", purpose: payment.purpose, amountCents,
        name: payment.name || "Not recorded", reference: payment.quoteNumber,
        totalCents: centsFromDollars(quote.data?.quote_total), balanceCents: payment.balanceCents,
      }),
      statusCallback: `${STRIPE_OWNER_ALERT_CALLBACK}?alert=${encodeURIComponent(alert.id)}`,
      timeoutMs: 10000,
    });
    const saved = await db
      .from("crm_stripe_alerts")
      .update({
        status: result.sent
          ? "accepted"
          : result.uncertain
            ? "unknown"
            : "failed",
        provider_sid: result.sid || null,
        provider_status: result.providerStatus || null,
        error: result.error || result.skipped || null,
      })
      .eq("id", alert.id)
      .eq("status", "sending");
    if (saved.error)
      throw new Error(
        "Stripe text was attempted; check Twilio before any resend.",
      );
  }
  return { status: "processed", attempted };
}
