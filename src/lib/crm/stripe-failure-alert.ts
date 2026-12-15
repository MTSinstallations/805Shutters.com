import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { stripeRecord, type StripeObject } from "@/lib/finance/stripe";
import { sendSms } from "@/lib/notify/twilio";
import { ownerPaymentAlertGate } from "./owner-payment-alert";
import type { RequestRow } from "./stripe-collection";

// Called only by reconciliation after fetching both the event and the latest
// PaymentIntent from the account API. Never notify from a webhook body alone.
export async function alertFailedStripePayment(
  db: SupabaseClient, account: string, event: StripeObject, latest: StripeObject,
  request: RequestRow, send: typeof sendSms = sendSms,
) {
  const attempt = stripeRecord(stripeRecord(event.data).object);
  const age = Date.now() - Number(event.created) * 1000;
  if (event.type !== "payment_intent.payment_failed" || event.livemode !== true ||
      !Number.isFinite(age) || age < -300000 || age > 86400000 ||
      latest.livemode !== true || !latest.id || latest.id !== attempt.id ||
      (event.account && event.account !== account) ||
      (stripeRecord(attempt.metadata).crm_request_id !== request.id && request.payment_intent_id !== latest.id) ||
      !["requires_payment_method","canceled"].includes(String(latest.status)) ||
      !request.livemode || request.account_id !== account || request.status === "paid" ||
      !request.job_id || !["deposit","balance"].includes(request.purpose) ||
      (request.payment_intent_id && request.payment_intent_id !== latest.id) ||
      stripeRecord(latest.metadata).crm_request_id !== request.id ||
      latest.currency !== "usd" || latest.amount !== Number(request.amount_cents)) return "ignored";
  // A retry generates another event for the same intent. Claim once, even
  // under simultaneous delivery or an uncertain Twilio response.
  const h = createHash("sha256").update("805:stripe-failure:" + account + ":" + latest.id).digest("hex");
  const id = [h.slice(0,8),h.slice(8,12),"5"+h.slice(13,16),"a"+h.slice(17,20),h.slice(20,32)].join("-");
  const metadata = { requestId: request.id, purpose: request.purpose, quoteId: request.quote_id };
  const claim = await db.from("crm_activity_events").insert({
    id, entity_type: "job", entity_id: request.job_id, actor_email: "stripe-reconciliation",
    action: "stripe.payment_failed", metadata,
  });
  if (claim.error?.code === "23505") return "duplicate";
  if (claim.error) throw new Error("Could not record Stripe payment failure.");
  return sendOwnerFailure(db, id, metadata, send);
}

export async function sendOwnerFailure(db: SupabaseClient, id: string, metadata: Record<string,unknown>, send: typeof sendSms = sendSms){
  const gate = ownerPaymentAlertGate();
  const result = gate.ok
    ? await send({to:gate.to, body:"Payment failed", ownerAlert:true, timeoutMs:10000})
    : {sent:false,skipped:gate.status};
  const status = result.sent ? "accepted" : "review";
  const saved = await db.from("crm_activity_events").update({
    metadata: { ...metadata, sms:status, providerId:result.sid, providerStatus:result.providerStatus,
      skipped:result.skipped, uncertain:result.uncertain, errorCode:result.errorCode },
  }).eq("id",id);
  if (saved.error) throw new Error("Failure text status needs review.");
  if (!result.sent) console.error("Payment failure owner text needs review.");
  return status;
}
