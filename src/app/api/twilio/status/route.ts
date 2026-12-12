import { bookingCallbackUrl } from "@/lib/crm/booking-notifications";
import { isValidTwilioWebhookSignature } from "@/lib/notify/twilio";
import { getSupabaseServiceClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const log = url.searchParams.get("log") || "";
  const form = new URLSearchParams(await request.text());
  if (url.search !== `?log=${log}` || !isValidTwilioWebhookSignature({
    authToken: process.env.TWILIO_AUTH_TOKEN, webhookUrl: bookingCallbackUrl(log),
    providedSignature: request.headers.get("x-twilio-signature"), form
  })) return new Response(null, { status: 401 });
  if (form.get("AccountSid") && form.get("AccountSid") !== process.env.TWILIO_ACCOUNT_SID)
    return new Response(null, { status: 403 });
  const sid = form.get("MessageSid") || "";
  const status = form.get("MessageStatus") || "";
  const code = form.get("ErrorCode") || "";
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(log) ||
      !/^(SM|MM)[0-9a-f]{32}$/i.test(sid)) return new Response(null, { status: 400 });
  if (!["queued","sent","delivered","undelivered","failed"].includes(status))
    return new Response(null, { status: 204 });

  const db = getSupabaseServiceClient();
  if (!db) return new Response(null, { status: 503 });
  // Signed reservation ID allows a callback to arrive before the API returns
  // its SID. Once bound, only that SID can advance this row. Never regress.
  const previous = ["sending", "queued"];
  if (status !== "queued") previous.push("sent");
  // A timed-out HTTP request can still produce a legitimate first receipt.
  const eligible = [
    `and(twilio_sid.eq.${sid},status.in.(${previous.join(",")}))`,
    "and(twilio_sid.is.null,status.eq.sending)",
    "and(twilio_sid.is.null,status.eq.failed,error_code.eq.outcome_unknown)"
  ];
  const { error } = await db.from("booking_message_log").update({
    twilio_sid: sid, status, error_code: /^\d{1,10}$/.test(code) ? code : null
  }).eq("id", log).or(eligible.join(","));
  return new Response(null, { status: error ? 503 : 204 });
}
