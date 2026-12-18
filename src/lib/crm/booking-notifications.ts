import { bookingSource } from "@/lib/notify/booking-source";
import { getLeadSourceFromRecord, isMissingLeadSourceColumnError } from "@/lib/lead-source";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendAppointmentConfirmation } from "@/lib/booking/confirmation-message";
import { isBookingDeliveryEnabled } from "@/lib/booking/delivery-config";
import { brandIdentity } from "@/lib/brand-identity";
import { toE164 } from "@/lib/notify/phone";
import { sendSms, type SmsResult } from "@/lib/notify/twilio";
import { sendCalendarAssignmentSms, type CalendarAssignmentSmsResult } from "./calendar-notifications";
import type { CrmCalendarEvent, CrmJob } from "./types";

type BookingEvent = CrmCalendarEvent & {
  send_customer_confirmation: boolean;
  notify_staff: boolean;
  notifications_status: string;
};

export function bookingCallbackUrl(logId: string) {
  const origin = process.env.BOOKING_NOTIFY_ORIGIN || brandIdentity.website;
  return `${origin}/api/twilio/status?log=${logId}`;
}

function customerNumber(phone: string) {
  if (!/^\+?[\d ().-]+$/.test(phone)) return null;
  const number = toE164(phone);
  if (phone.startsWith("+") && number !== "+" + phone.replace(/\D/g, "")) return null;
  if (!number || !/^\+[1-9]\d{7,14}$/.test(number)) return null;
  if (number.startsWith("+1") && !/^\+1[2-9]\d{2}[2-9]\d{6}$/.test(number)) return null;
  return number;
}

type Kind = "customer" | "staff";
type Send = (statusCallback: string) => Promise<SmsResult>;

// Never retry an ambiguous send. An early signed callback may already have
// bound the SID and advanced the reservation by the time Twilio responds.
async function loggedSend(db: SupabaseClient, event: BookingEvent, kind: Kind,
  to: string, send: Send): Promise<SmsResult> {
  const id = randomUUID();
  const { error } = await db.from("booking_message_log").insert({
    id, event_id: event.id, kind, to_number: to, status: "sending"
  });
  if (error) return { sent: false, error: error.code === "23505" ? "already_reserved" : "reservation_failed" };

  const result: SmsResult = Date.parse(event.start_at) > Date.now()
    ? await send(bookingCallbackUrl(id)).catch(() => ({ sent: false, uncertain: true }))
    : { sent: false, skipped: "past_appointment" };
  const failed = !result.sent || !result.sid || ["failed", "undelivered"].includes(result.providerStatus || "");
  const expired = result.skipped === "past_appointment";
  const initial = result.providerStatus;
  const status = expired ? "skipped" : failed ? "failed"
    : initial === "sent" || initial === "delivered" ? initial : "queued";
  const code = result.errorCode || (result.uncertain ? "outcome_unknown" : result.skipped || "send_failed");
  const { error: saveError } = await db.from("booking_message_log").update({
    status, twilio_sid: result.sid || null, error_code: failed ? code : null
  }).eq("id", id).eq("status", "sending");
  if (saveError) return { sent: false, error: "log_update_failed", uncertain: true, sid: result.sid };
  // Do not put exceptions or arbitrary provider messages into CRM activity.
  return failed ? { sent: false, error: code, uncertain: result.uncertain, sid: result.sid } : result;
}

async function logSkip(db: SupabaseClient, event: BookingEvent, kind: Kind, reason: string) {
  const { error } = await db.from("booking_message_log").insert({
    event_id: event.id, kind, status: "skipped", error_code: reason
  });
  if (error) throw new Error("skip_log_failed");
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

/** The caller must own 'sending', either at UI insert or via the pending-only claim. */
export async function sendBookingNotifications(db: SupabaseClient, event: BookingEvent,
  ui?: { linkedJob: CrmJob | null }) {
  let staffNotification: CalendarAssignmentSmsResult = { sent: false, deliveries: [] };
  let customerConfirmation: SmsResult = { sent: false, skipped: "Customer confirmation not requested or unavailable" };
  if (event.notifications_status !== "sending") {
    return { customerConfirmation, staffNotification, outcome: { notifications_status: event.notifications_status } };
  }
  const failures: string[] = [];
  const start = new Date(event.start_at);
  const ineligible = !(start.getTime() > Date.now()) ? "past_appointment"
    : event.status !== "scheduled" || event.event_type === "block" ? "inactive_appointment" : null;

  try {
    type JobFields = Pick<CrmJob, "customer_name" | "phone" | "address" | "city" | "product_interest" | "lead_source" | "meta">;
    let job: JobFields | null | undefined = ui?.linkedJob;
    if (!ineligible && !job && event.job_id) {
      const fields = "customer_name,phone,address,city,product_interest,meta" as const;
      const loadJob = (columns: string) => db.from("crm_jobs").select(columns).eq("id", event.job_id).single<JobFields>();
      let { data, error } = await loadJob(fields + ",lead_source");
      if (isMissingLeadSourceColumnError(error)) ({ data, error } = await loadJob(fields));
      if (error) throw new Error("job_read_failed");
      job = data;
    }
    const meta = event.meta || {};
    const snapshot = meta.appointmentCustomer && typeof meta.appointmentCustomer === "object"
      ? meta.appointmentCustomer as Record<string, unknown> : {};
    // A cleared appointment number must not silently text an older job number.
    const phone = "phone" in snapshot ? text(snapshot.phone) : job?.phone || text(meta.customer_phone);
    const productInterest = text(snapshot.productInterest) || job?.product_interest || text(meta.product_interest);
    const skipStaff = ineligible || (!event.notify_staff ? "staff_disabled" : null);
    if (skipStaff) {
      staffNotification.skipped = skipStaff;
      await logSkip(db, event, "staff", skipStaff);
    } else {
      const source = text(meta.bookingChannel) || (meta.returnVisit ? "Repeat Customer" : "")
        || text(snapshot.leadSource) || text(meta.leadSource) || getLeadSourceFromRecord(meta) || getLeadSourceFromRecord(job)
        || text(meta.bookedVia) || text(meta.bookingSource);
      staffNotification = await sendCalendarAssignmentSms({
        bookingChannel: bookingSource(source),
        assignedTo: event.assigned_to, title: event.title, startAt: event.start_at, endAt: event.end_at,
        location: event.location || job?.address || null,
        city: "city" in snapshot ? text(snapshot.city) : job?.city || text(meta.customer_city),
        customerName: text(snapshot.name) || job?.customer_name || text(meta.customer_name),
        phone, productInterest
      }, input => loggedSend(db, event, "staff", input.to!, statusCallback =>
        sendSms({ ...input, timeoutMs: 15000, statusCallback })));
      if (!staffNotification.deliveries.length) await logSkip(db, event, "staff", "no_assignee");
      for (const { rep, result } of staffNotification.deliveries) {
        if (result.skipped) await logSkip(db, event, "staff", `missing_number_${rep}`);
        if (result.error) failures.push(`${rep}: ${result.error}`);
      }
    }

    const to = customerNumber(phone);
    const skip = ineligible || (!event.send_customer_confirmation ? "confirmation_off"
      : event.event_type !== "sales_consult" ? "not_consultation"
      : !isBookingDeliveryEnabled() ? "delivery_disabled" : !to ? "invalid_phone" : null);
    if (skip || !to) {
      await logSkip(db, event, "customer", skip || "invalid_phone");
    } else {
      customerConfirmation = await loggedSend(db, event, "customer", to, statusCallback =>
        sendAppointmentConfirmation({
          phone, startAt: start.toISOString(), assignedTo: event.assigned_to,
          productInterest: productInterest || undefined, statusCallback
        }));
      if (customerConfirmation.error) failures.push(`customer: ${customerConfirmation.error}`);
    }
  } catch {
    failures.push("notification_processing_failed");
  }

  const accepted = customerConfirmation.sent || staffNotification.sent;
  const outcome = {
    notifications_status: failures.length ? "failed" : !accepted || (ui && !event.send_customer_confirmation) ? "skipped" : "sent",
    notifications_sent_at: accepted ? new Date().toISOString() : null,
    notifications_error: failures.join(", ") || null
  };
  const { error } = await db.from("crm_calendar_events").update(outcome)
    .eq("id", event.id).eq("notifications_status", "sending").select("id").single();
  if (error) {
    console.warn("Booking notification outcome could not be saved", event.id);
    return { customerConfirmation, staffNotification, outcome: { notifications_status: "sending" } };
  }
  return { customerConfirmation, staffNotification, outcome };
}
