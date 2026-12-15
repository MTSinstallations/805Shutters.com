import { bookingSource, type BookingSource } from "@/lib/notify/booking-source";
import { ownerMessage } from "@/lib/notify/owner-receipt";
import { isMikeAlertRecipient, OWNER_PHONE, OWNER_ALERT_FROM_PHONE } from "@/lib/notify/owner-alert-routing";
import type { SupabaseClient } from "@supabase/supabase-js";
import { brandIdentity, officialContactLine } from "@/lib/brand-identity";
import { sendMetaBookingSms, metaBookingSmsEnabled } from "@/lib/notify/meta-booking-sms";
import type { MetaSource } from "@/lib/meta-booking-alert";
import { sendAgentStaffBookingSms } from "@/lib/notify/agent-staff-sms";
import { AGENT_STAFF_SMS_FOOTER } from "@/lib/sms/staff-booking-notice";
import { sendSms } from "@/lib/notify/twilio";
import { sendAppointmentConfirmation } from "./confirmation-message";
import { salesRepSmsNumberForName, sendCalendarAssignmentSms } from "@/lib/crm/calendar-notifications";
import { syncAppointmentToGoogleCalendars } from "@/lib/google/calendar";
import { applyQueuedGoogleCalendarSync } from "@/lib/google/calendar-sync";
import { syncSelfBookingCustomerDetails } from "./customer-snapshot";
import { isBookingDeliveryEnabled } from "./delivery-config";
import { sendMetaScheduleEvent } from "./meta-schedule";
type BookingAutomationDetails = {
  bookingChannel?: BookingSource;
  metaSource?: MetaSource | null;
  leadId: string;
  jobId: string;
  calendarEventId: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  windowCount: number | null;
  appointmentDurationMinutes: number;
  productInterest: string;
  productTypes: string[];
  notes: string;
  followUpRequested: boolean;
  startAt: string;
  endAt: string;
};

const defaultStaffEmail = brandIdentity.email;
// Internal alert recipient: keep separate from the public phone-agent number.
const defaultStaffSmsNumbers = ["805-806-9344"];
function splitList(value: string | undefined) {
  return (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueItems<T>(items: T[]) {
  return Array.from(new Set(items));
}

function staffEmailRecipients() {
  return uniqueItems([
    defaultStaffEmail,
    ...splitList(process.env.BOOKING_STAFF_EMAIL),
  ]);
}

function staffSmsRecipients() {
  return uniqueItems([
    ...defaultStaffSmsNumbers,
    ...splitList(process.env.CRM_APPOINTMENT_ALERT_SMS_NUMBERS),
  ])
    .map(normalizeSmsPhone)
    .filter(Boolean)
    .filter((item, index, items) => items.indexOf(item) === index);
}

async function sendBookingAlert(payload: Record<string, unknown>) {
  const webhookUrl =
    process.env.BOOKING_ALERT_WEBHOOK_URL || process.env.LEAD_WEBHOOK_URL;
  if (!webhookUrl) return;

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Booking webhook did not confirm receipt");
}

function normalizeSmsPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return phone.startsWith("+") ? phone : "";
}

function formatAppointmentForSms(startAt: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(startAt));
}

async function sendSmsMessage({ to, body, ownerAlert, mediaUrls }: {
  to: string; body: string; ownerAlert?: boolean; mediaUrls?: string[];
}) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_FROM_PHONE;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  const toPhone = normalizeSmsPhone(to);

  if (
    !accountSid ||
    !authToken ||
    (!fromPhone && !messagingServiceSid) ||
    !toPhone
  ) {
    return false;
  }

  const form = new URLSearchParams({ To: toPhone });
  if (body) form.set("Body", body);
  for (const url of mediaUrls || []) form.append("MediaUrl", url);

  if (messagingServiceSid) {
    form.set("MessagingServiceSid", messagingServiceSid);
  } else if (fromPhone) {
    form.set("From", fromPhone);
  }
  if (ownerAlert) form.set("From", OWNER_ALERT_FROM_PHONE);

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      },
    );

    if (!response.ok) {
      console.error("Staff alert rejected", response.status);
      return false;
    }

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

async function sendSmsConfirmation({
  phone,
  startAt,
  productInterest,
  productTypes,
}: {
  phone: string;
  startAt: string;
  productInterest: string;
  productTypes: string[];
}) {
  return sendAppointmentConfirmation({ phone, startAt, assignedTo: "Jessica", productInterest: productTypes.length ? productInterest : undefined });
}

async function sendStaffSmsAlerts(details: BookingAutomationDetails) {
  const owner = normalizeSmsPhone(process.env.MIKE_805_SALES_SMS_NUMBER || "");
  const assignmentTo = normalizeSmsPhone(salesRepSmsNumberForName("Mike") || "");
  const recipients = staffSmsRecipients().filter(to => {
    if (details.metaSource && to === owner) return false;
    return !(process.env.OWNER_RECEIPTS_ENABLED === "true" && to === OWNER_PHONE && owner === to && assignmentTo === to);
  });
  if (!recipients.length) return true;

  const body = [
    `New 805 booking: ${details.name}`,
    formatAppointmentForSms(details.startAt),
    details.followUpRequested
      ? "FOLLOW-UP REQUESTED to confirm details"
      : "No follow-up meeting needed",
    `Phone: ${details.phone}`,
    details.email ? `Email: ${details.email}` : null,
    `Address: ${details.address}`,
    details.windowCount ? `Windows: ${details.windowCount}` : null,
    `Length: ${formatDuration(details.appointmentDurationMinutes)}`,
    details.productTypes.length ? `Interest: ${details.productInterest}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const results = await Promise.all(
    recipients.map((to) => {
      const ownerAlert = isMikeAlertRecipient(to);
      const message = ownerAlert ? ownerMessage(to, body, {
        kind: "booking", source: details.bookingChannel || "Website", name: details.name, startAt: details.startAt, endAt: details.endAt,
        phone: details.phone, address: details.address, service: details.productInterest,
        details: [
          details.email,
          details.windowCount ? `Windows: ${details.windowCount}` : "",
          formatDuration(details.appointmentDurationMinutes),
          details.followUpRequested ? "Follow-up requested" : "No follow-up needed",
        ].filter(Boolean),
      }) : { body };
      return sendSmsMessage({ to, ...message, ownerAlert });
    }),
  );
  return results.length > 0 && results.every(Boolean);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatAppointmentForEmail(startAt: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(startAt));
}

function formatDuration(minutes: number) {
  const hours = minutes / 60;
  return Number.isInteger(hours)
    ? `${hours} hour${hours === 1 ? "" : "s"}`
    : `${minutes} minutes`;
}

function bookingPlainText(
  details: BookingAutomationDetails,
  customerFacing: boolean,
) {
  const appointmentLabel = formatAppointmentForEmail(details.startAt);

  if (customerFacing) {
    const firstName = details.name.trim().split(/\s+/)[0] || "there";
    return [
      `Hi ${firstName},`,
      "",
      "You're all set — your free in-home consultation with 805 Shutters is confirmed.",
      "",
      `When:  ${appointmentLabel}`,
      `Length: ${formatDuration(details.appointmentDurationMinutes)}`,
      `Where: ${details.address}`,
      details.productTypes.length
        ? `Interested in: ${details.productInterest}`
        : null,
      "",
      "Our designer will bring samples, measure your windows, and put together an honest quote — no pressure.",
      "",
      `Need to reschedule or have a question? Just reply to this email or call/text ${brandIdentity.phone}.`,
      "",
      officialContactLine,
      "",
      "See you soon,",
      "805 Shutters",
    ]
      .filter((line) => line !== null)
      .join("\n");
  }

  return [
    `New 805 Shutters booking: ${details.name}`,
    "",
    `Appointment: ${appointmentLabel}`,
    `Phone: ${details.phone}`,
    details.email ? `Email: ${details.email}` : null,
    `Address: ${details.address}`,
    details.windowCount
      ? `Approximate window quantity: ${details.windowCount}`
      : null,
    `Estimated appointment length: ${formatDuration(details.appointmentDurationMinutes)}`,
    details.productTypes.length
      ? `Product interest: ${details.productInterest}`
      : null,
    details.notes ? `Notes: ${details.notes}` : null,
    "",
    `Lead ID: ${details.leadId}`,
    `CRM job ID: ${details.jobId}`,
    `Calendar event ID: ${details.calendarEventId}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function bookingHtml(
  details: BookingAutomationDetails,
  customerFacing: boolean,
) {
  if (customerFacing) {
    const firstName = escapeHtml(
      details.name.trim().split(/\s+/)[0] || "there",
    );
    const appointmentLabel = escapeHtml(
      formatAppointmentForEmail(details.startAt),
    );
    const appointmentLength = escapeHtml(
      formatDuration(details.appointmentDurationMinutes),
    );
    const address = escapeHtml(details.address);
    const interest = details.productTypes.length
      ? `<p style="margin:6px 0 0;color:#555">Interested in: ${escapeHtml(details.productInterest)}</p>`
      : "";

    return `<div style="font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:8px;color:#1a1a1a;line-height:1.6">
  <p style="font-size:22px;font-weight:600;margin:0 0 2px">You're booked 🎉</p>
  <p style="margin:0 0 22px;color:#666">Thanks for choosing 805 Shutters, ${firstName}.</p>
  <div style="background:#f5f4f2;border-radius:12px;padding:18px 20px;margin:0 0 22px">
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#999">Your consultation</p>
    <p style="margin:0 0 10px;font-size:17px;font-weight:600">${appointmentLabel}</p>
    <p style="margin:0 0 6px;color:#555">Estimated length: ${appointmentLength}</p>
    <p style="margin:0;color:#555">${address}</p>
    ${interest}
  </div>
  <p style="margin:0 0 22px">Our designer will bring samples, measure your windows, and put together an honest quote — no pressure, just ideas.</p>
  <p style="margin:0;color:#666">Need to reschedule or have a question? Reply to this email or call/text <a href="${brandIdentity.phoneHref}" style="color:#1a1a1a;font-weight:600">${brandIdentity.phone}</a>.</p>
  <div style="border-top:1px solid #d8d8d2;margin:24px 0 0;padding-top:16px;font-size:13px;line-height:1.6;color:#666">
    <strong style="color:#1a1a1a">Official 805 Shutters contact</strong><br>
    <a href="${brandIdentity.website}" style="color:#1a1a1a;font-weight:600">${brandIdentity.domain}</a> &middot; ${brandIdentity.phone} &middot; <a href="${brandIdentity.emailHref}" style="color:#1a1a1a">${brandIdentity.email}</a>
  </div>
</div>`;
  }

  const lines = bookingPlainText(details, false)
    .split("\n")
    .map((line) => (line ? `<p>${escapeHtml(line)}</p>` : "<br />"))
    .join("");

  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">${lines}</div>`;
}

async function sendBookingEmail({
  to,
  subject,
  text,
  html,
  replyTo,
}: {
  to: string[];
  subject: string;
  text: string;
  html: string;
  replyTo?: string | null;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.BOOKING_EMAIL_FROM ||
    process.env.RESEND_FROM ||
    "805 Shutters <805@805shutters.com>";
  if (!apiKey || !from || !to.length) return false;

  const payload: Record<string, unknown> = {
    from,
    to,
    subject,
    text,
    html,
  };

  if (replyTo) {
    payload.reply_to = replyTo;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(await response.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

async function sendCustomerEmailConfirmation(
  details: BookingAutomationDetails,
) {
  if (!details.email) return false;

  return sendBookingEmail({
    to: [details.email],
    subject: "805 Shutters consultation confirmed",
    text: bookingPlainText(details, true),
    html: bookingHtml(details, true),
    replyTo: process.env.BOOKING_EMAIL_REPLY_TO || defaultStaffEmail,
  });
}

async function sendStaffBookingEmail(details: BookingAutomationDetails) {
  return sendBookingEmail({
    to: staffEmailRecipients(),
    subject: `New 805 booking: ${details.name}`,
    text: bookingPlainText(details, false),
    html: bookingHtml(details, false),
    replyTo:
      details.email || process.env.BOOKING_EMAIL_REPLY_TO || defaultStaffEmail,
  });
}

export async function sendTimeRequestSms(details: Pick<BookingAutomationDetails, "name" | "phone" | "email" | "address" | "notes" | "startAt" | "productInterest" | "windowCount">) {
  const to = salesRepSmsNumberForName("Mike");
  if (!to) throw new Error("Mike SMS destination is not configured");
  const body = [
    "805 Shutters — consultation time REQUEST (not booked)",
    `${details.name}: ${formatAppointmentForSms(details.startAt)} Pacific · 1 hour`,
    `Customer phone: ${details.phone}`,
    details.email ? `Email: ${details.email}` : null,
    `Address: ${details.address}`,
    details.productInterest !== "consultation" ? `Coverings: ${details.productInterest}` : null,
    details.windowCount ? `Approx. windows: ${details.windowCount}` : null,
    details.notes ? `Notes: ${details.notes}` : null,
    "Customer is awaiting confirmation. Contact the customer at the number above.",
  ].filter(Boolean).join("\n");
  // Leave room for the Twilio message limit, while preserving contact/time/address.
  const result = await sendSms({ to, ownerAlert: true, body: body.length > 1550 ? body.slice(0, 1460) + "\nFull notes in CRM. Customer awaiting confirmation." : body });
  if (!result.sent || !result.sid) throw new Error("Owner SMS not confirmed by provider");
  return { sid: result.sid, status: result.providerStatus || "accepted" };
}

export const bookingEffectKinds = [
  "customer_sms",
  "customer_email",
  "staff_email",
  "staff_sms",
  "assignment_sms",
  "google_calendar",
  "customer_snapshot",
  "webhook",
];
export async function deliverBookingEffect(
  supabase: SupabaseClient,
  kind: string,
  details: BookingAutomationDetails & { bookingNotes: string },
) {
  let result: unknown = true;
  switch (kind) {
    case "meta_booking_sms": {
      if (!details.metaSource) return "skipped";
      const sms = await sendMetaBookingSms(supabase, { ...details, metaSource: details.metaSource });
      if (sms.skipped === "disabled") return "skipped";
      result = sms;
      break;
    }
    case "customer_sms":
      result = await sendSmsConfirmation(details);
      break;
    case "customer_email":
      if (!details.email) return "skipped";
      result = await sendCustomerEmailConfirmation(details);
      break;
    case "staff_email":
      result = await sendStaffBookingEmail(details);
      break;
    case "staff_sms":
      result = await sendStaffSmsAlerts(details);
      break;
    case "assignment_sms":
      const separateMeta = details.metaSource && process.env.OWNER_RECEIPTS_ENABLED === "true"
        && isMikeAlertRecipient(OWNER_PHONE) && metaBookingSmsEnabled();
      const assignment = await sendCalendarAssignmentSms({
        bookingChannel: details.bookingChannel || bookingSource(details.metaSource, "Website"),
        separateOwnerAlertTo: separateMeta ? OWNER_PHONE : undefined,
        assignedTo: "Jessica",
        title: `${details.name} consultation`,
        startAt: details.startAt,
        endAt: details.endAt,
        location: details.address,
        customerName: details.name,
        phone: details.phone,
        productInterest: details.productInterest,
        followUpRequested: details.followUpRequested,
      });
      result =
        assignment.sent && assignment.deliveries.every((d) => d.result.sent);
      break;
    case "customer_snapshot":
      await syncSelfBookingCustomerDetails(supabase, details);
      break;
    case "webhook":
      if (
        !process.env.BOOKING_ALERT_WEBHOOK_URL &&
        !process.env.LEAD_WEBHOOK_URL
      )
        return "skipped";
      await sendBookingAlert({ type: "805_self_booking", ...details });
      break;
    case "google_calendar": {
      const sync = await syncAppointmentToGoogleCalendars({
        summary: `${details.name} consultation`,
        description: details.bookingNotes,
        location: details.address,
        startAt: details.startAt,
        endAt: details.endAt,
        timeZone: "America/Los_Angeles",
      });
      if (!sync.synced)
        throw new Error("Google Calendar export was not confirmed");
      const { error } = await supabase.rpc("booking_merge_event_metadata", {
        p_id: details.calendarEventId,
        p_metadata: {
          googleCalendarEventIds: Object.fromEntries(
            sync.results
              .filter((r) => r.eventId)
              .map((r) => [r.calendar, r.eventId]),
          ),
          googleCalendarHtmlLinks: Object.fromEntries(
            sync.results
              .filter((r) => r.htmlLink)
              .map((r) => [r.calendar, r.htmlLink]),
          ),
        },
      });
      if (error) throw error;
      break;
    }
    default:
      throw new Error("Unknown booking effect");
  }
  if (
    result === false ||
    result === 0 ||
    (result && typeof result === "object" && "sent" in result && !result.sent)
  )
    throw new Error("Provider did not confirm delivery");
  return "sent";
}

export function agentStaffBookingText(payload: { name?: string; startAt: string; address?: string; phone?: string }) {
  return [
    "805 Shutters: booked VIA AGENT.",
    `${payload.name || "Customer"}, ${formatAppointmentForSms(payload.startAt)}.`,
    payload.address ? `Address: ${payload.address}.` : null,
    payload.phone ? `Phone: ${payload.phone}.` : null,
    "Assigned to Jessica.",
  ].filter(Boolean).join(" ") + `\n${AGENT_STAFF_SMS_FOOTER}`;
}

export function staffSmsNoticePhase(providerStatus?: string) {
  return (providerStatus || "accepted") === "delivered" ? "delivered" as const : "accepted" as const;
}

const agentStaffKinds = {
  agent_staff_sms_jessica: "Jessica",
  agent_staff_sms_mike: "Mike",
} as const;

export async function settleAgentStaffSms(
  supabase: SupabaseClient,
  kind: string,
  payload: BookingAutomationDetails & { recipient?: string; bookedVia?: string; calendarEventId?: string },
) {
  const recipient = agentStaffKinds[kind as keyof typeof agentStaffKinds];
  if (!recipient || payload.recipient !== recipient || payload.bookedVia !== "agent") {
    return { status: "failed" as const, lastError: "Agent staff notice is missing its recipient or attribution", completed: true };
  }
  const { data: event, error } = await supabase
    .from("crm_calendar_events")
    .select("start_at,end_at,status,notes,meta")
    .eq("id", payload.calendarEventId)
    .maybeSingle();
  if (error) return { status: "uncertain" as const, lastError: "Calendar row could not be read; reconcile before retry", completed: false };
  if (!event || ["canceled", "cancelled"].includes(String(event.status || "").toLowerCase())) {
    return { status: "skipped" as const, lastError: "Calendar appointment is missing or canceled", completed: true };
  }
  if (Date.parse(event.start_at) !== Date.parse(payload.startAt) || Date.parse(event.end_at) !== Date.parse(payload.endAt)) {
    return { status: "skipped" as const, lastError: "Calendar appointment moved; reconcile before notifying", completed: true };
  }
  const meta = (event.meta || {}) as { bookedVia?: string };
  if (meta.bookedVia !== "agent" || !String(event.notes || "").toLowerCase().includes("via agent")) {
    return { status: "failed" as const, lastError: "Calendar source is not attributed to the agent", completed: true };
  }
  const to = salesRepSmsNumberForName(recipient);
  if (!to) return { status: "failed" as const, lastError: `${recipient} SMS number is not configured`, completed: true };
  const body = agentStaffBookingText(payload);
  const message = recipient === "Mike" ? ownerMessage(to, body, {
    kind: "booking", source: "Phone agent", name: payload.name || "Customer", phone: payload.phone,
    startAt: payload.startAt, endAt: payload.endAt, address: payload.address, service: payload.productInterest,
    details: ["Assigned to Jessica"],
  }) : { body };
  const result = await sendAgentStaffBookingSms({ to, ...message, body: message.body || AGENT_STAFF_SMS_FOOTER });
  if (result.sent && result.sid) {
    const providerStatus = result.providerStatus || "accepted";
    return {
      status: "sent" as const,
      lastError: null,
      completed: true,
      payload: {
        ...payload,
        smsProvider: { sid: result.sid, status: providerStatus },
        noticePhase: staffSmsNoticePhase(providerStatus),
      },
    };
  }
  if (result.uncertain) return { status: "uncertain" as const, lastError: "Provider outcome unknown; reconcile before retry", completed: false };
  return { status: "failed" as const, lastError: result.error || result.skipped || "Provider did not accept the staff text", completed: true };
}
export async function processBookingOutbox(
  supabase: SupabaseClient,
  bookingKey?: string,
) {
  const customerDeliveryEnabled = isBookingDeliveryEnabled();
  // CAPI retries use the same event ID/time and are safe to deduplicate.
  const { error: recoveryError } = await supabase.from("booking_outbox")
    .update({ status: "pending", last_error: "META_WORKER_INTERRUPTED" })
    .eq("kind", "meta_schedule").eq("status", "processing")
    .lt("claimed_at", new Date(Date.now() - 15 * 60000).toISOString());
  if (recoveryError) throw recoveryError;
  // Ambiguous in-flight deliveries are not automatically replayed: staff must
  // verify the provider before any retry that could contact a customer twice.
  if (customerDeliveryEnabled) await supabase
    .from("booking_outbox")
    .update({
      status: "uncertain",
      last_error: "Worker interrupted; verify provider before retry",
    })
    .neq("kind", "meta_schedule")
    .eq("status", "processing")
    .lt("claimed_at", new Date(Date.now() - 15 * 60000).toISOString());
  let query = supabase
    .from("booking_outbox")
    .select("id")
    .eq("status", "pending")
    .order("id")
    .limit(40);
  if (!customerDeliveryEnabled) query = query.eq("kind", "meta_schedule");
  if (bookingKey) query = query.eq("booking_key", bookingKey);
  const { data, error } = await query;
  if (error) throw error;
  for (const item of data || []) {
    const { data: effect, error: claimError } = await supabase.rpc(
      "booking_claim_effect",
      { p_id: item.id },
    );
    if (claimError) throw claimError;
    if (!effect) continue;
    try {
      if (effect.kind in agentStaffKinds) {
        const outcome = await settleAgentStaffSms(supabase, effect.kind, effect.payload);
        const { error: noticeError } = await supabase.from("booking_outbox").update({
          status: outcome.status,
          last_error: outcome.lastError,
          ...(outcome.completed ? { completed_at: new Date().toISOString() } : {}),
          ...(outcome.payload ? { payload: outcome.payload } : {}),
        }).eq("id", item.id).eq("status", "processing");
        if (noticeError) throw noticeError;
        continue;
      }
      if (effect.kind === "meta_schedule") {
        try {
          const receipt = await sendMetaScheduleEvent(effect.payload);
          const { error: receiptError } = await supabase.from("booking_outbox")
            .update({ status: "sent", completed_at: receipt.acceptedAt, last_error: null,
              payload: { eventId: receipt.eventId, eventTime: effect.payload.eventTime, metaReceipt: receipt } })
            .eq("id", item.id).eq("status", "processing");
          if (receiptError) throw new Error("META_RECEIPT_SAVE_FAILED");
          console.info("Booking Schedule CAPI accepted", { eventId: receipt.eventId });
        } catch (error) {
          const code = error instanceof Error && /^META_[A-Z0-9_]+$/.test(error.message)
            ? error.message : "META_DELIVERY_FAILURE";
          console.error("Booking Schedule CAPI pending", { eventId: effect.payload.eventId, code });
          const { error: retryError } = await supabase.from("booking_outbox")
            .update({ status: "pending", last_error: code }).eq("id", item.id).eq("status", "processing");
          if (retryError) throw retryError;
        }
        continue;
      }
      // CRM calendar changes are reconciled here. Legacy booking rows that
      // predate the trigger still use the create-only path below.
      if (effect.kind === "google_calendar" && effect.payload?.sync === "reconcile") {
        try {
          const outcome = await applyQueuedGoogleCalendarSync(supabase, effect.payload);
          const { data: current, error: currentError } = await supabase
            .from("booking_outbox")
            .select("payload")
            .eq("id", item.id)
            .maybeSingle();
          if (currentError) throw currentError;
          const claimedToken = String(effect.payload.syncToken || "");
          const currentToken = String((current?.payload as { syncToken?: string } | null)?.syncToken || "");
          if (claimedToken && currentToken && claimedToken !== currentToken) {
            const { error: reopenError } = await supabase.from("booking_outbox").update({
              status: "pending",
              last_error: null,
            }).eq("id", item.id);
            if (reopenError) throw reopenError;
            continue;
          }
          const { error: saveError } = await supabase.from("booking_outbox").update({
            status: outcome.status,
            last_error: outcome.lastError,
            ...(outcome.completed ? { completed_at: new Date().toISOString() } : {}),
            payload: {
              ...effect.payload,
              googleCalendarEventIds: outcome.eventIds,
              googleCalendarHtmlLinks: outcome.htmlLinks,
            },
          }).eq("id", item.id).eq("status", "processing");
          if (saveError) throw saveError;
        } catch (error) {
          await supabase.from("booking_outbox").update({
            status: "pending",
            last_error: error instanceof Error ? error.message.slice(0, 500) : "Google Calendar sync failed",
          }).eq("id", item.id).eq("status", "processing");
        }
        continue;
      }
      // A paused worker may have accumulated confirmations for visits that
      // have since happened, moved, or been canceled. Never send those to a
      // customer or recreate an obsolete calendar entry during recovery.
      if (["customer_sms", "customer_email", "google_calendar", "webhook", "customer_snapshot", "meta_booking_sms"].includes(effect.kind)) {
        const { data: event, error: eventError } = await supabase
          .from("crm_calendar_events")
          .select("start_at,end_at,status")
          .eq("id", effect.payload.calendarEventId)
          .maybeSingle();
        if (eventError) throw eventError;
        const obsolete = !event ||
          ["canceled", "cancelled"].includes(event.status?.toLowerCase()) ||
          Date.parse(event.start_at) !== Date.parse(effect.payload.startAt) ||
          Date.parse(event.end_at) !== Date.parse(effect.payload.endAt) ||
          Date.parse(event.start_at) <= Date.now();
        if (obsolete) {
          const { error: skipError } = await supabase.from("booking_outbox")
            .update({ status: "skipped", completed_at: new Date().toISOString(), last_error: "Original appointment is past, canceled, moved, or missing" })
            .eq("id", item.id).eq("status", "processing");
          if (skipError) throw skipError;
          continue;
        }
      }
      if (effect.kind === "owner_time_request_sms" && Date.parse(effect.payload.startAt) <= Date.now()) {
        const { error: expiredError } = await supabase.from("booking_outbox").update({ status: "skipped", completed_at: new Date().toISOString(), last_error: "Requested time has passed; follow up in CRM" }).eq("id", item.id).eq("status", "processing");
        if (expiredError) throw expiredError;
        continue;
      }
      const provider = effect.kind === "owner_time_request_sms" ? await sendTimeRequestSms(effect.payload) : null;
      const status = provider ? "sent" : await deliverBookingEffect(supabase, effect.kind, effect.payload);
      const { error: saveError } = await supabase
        .from("booking_outbox")
        .update({ status, completed_at: new Date().toISOString(), ...(provider ? { payload: { ...effect.payload, smsProvider: provider } } : {}) })
        .eq("id", item.id)
        .eq("status", "processing");
      if (saveError) throw saveError;
    } catch {
      if (effect.kind === "meta_schedule") throw new Error("META_RETRY_SAVE_FAILED");
      await supabase
        .from("booking_outbox")
        .update({
          status: "uncertain",
          last_error: "Delivery not confirmed; check provider before retry",
        })
        .eq("id", item.id);
    }
  }
  return { processed: data?.length || 0 };
}
