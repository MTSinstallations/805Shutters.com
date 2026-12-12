import { createHmac, randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as notify } from "@/app/api/internal/booking-notify/route";
import { POST as callback } from "@/app/api/twilio/status/route";
import { twilioWebhookSignature } from "@/lib/notify/twilio";
import { bookingCallbackUrl } from "./booking-notifications";

const id = randomUUID();
const secret = randomUUID();
const signature = createHmac("sha256", secret).update(id).digest("hex");
const sid = "SM" + "a".repeat(32);
const base = {
  id, title: "Test consultation", assigned_to: "Jessica", event_type: "sales_consult", status: "scheduled",
  start_at: "2035-09-10T17:00:00Z", end_at: "2035-09-10T18:00:00Z", meta: { customer_phone: "8055550101" },
  send_customer_confirmation: true, notify_staff: true
};
const request = (header = signature) => new Request("https://stage.invalid/api/internal/booking-notify", {
  method: "POST", headers: { "x-booking-notify-signature": header }, body: JSON.stringify({ event_id: id })
});

beforeEach(() => {
  for (const [key, value] of Object.entries({
    NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid", SUPABASE_SERVICE_ROLE_KEY: randomUUID(),
    BOOKING_NOTIFY_SECRET: secret, BOOKING_NOTIFY_ORIGIN: "https://stage.invalid", BOOKING_DELIVERY_ENABLED: "true",
    JESSICA_805_APPOINTMENT_SMS_NUMBER: "8055550102", MIKE_805_APPOINTMENT_SMS_NUMBER: "8055550103",
    TWILIO_ACCOUNT_SID: "AClocal", TWILIO_AUTH_TOKEN: secret, TWILIO_FROM_PHONE: "+18055550100",
    TWILIO_MESSAGING_SERVICE_SID: ""
  })) vi.stubEnv(key, value);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

function intercept(patch = {}, rejectCustomer = false) {
  let pending = true;
  const sends: URLSearchParams[] = [];
  const writes: { table: string; params: URLSearchParams; body: Record<string, string> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const { hostname, pathname, searchParams: params } = new URL(url);
    if (hostname === "api.twilio.com") {
      const message = new URLSearchParams(String(init.body));
      sends.push(message);
      if (rejectCustomer && message.get("To") === "+18055550101")
        return Response.json({ code: 21211, message: "sensitive provider detail" }, { status: 400 });
      return Response.json({ sid: "SM" + randomUUID().replaceAll("-", ""), status: "queued" });
    }
    const table = pathname.split("/").at(-1)!;
    const body = JSON.parse(String(init.body));
    writes.push({ table, params, body });
    if (body.notifications_status === "sending") {
      const claimed = pending;
      pending = false;
      return Response.json(claimed ? [{ ...base, ...patch, ...body }] : []);
    }
    if (table === "crm_calendar_events") return Response.json({ id });
    return new Response(null, { status: 204 });
  });
  return { writes, sends };
}

it("requires the event-specific header and claims pending exactly once", async () => {
  const { writes, sends } = intercept();
  for (const bad of ["", "0".repeat(64), secret]) expect((await notify(request(bad))).status).toBe(401);
  expect(writes).toHaveLength(0);
  const responses = await Promise.all([notify(request()), notify(request())]);
  expect(responses.map(r => r.status)).toEqual([204, 204]);
  expect(writes[0].params.get("notifications_status")).toBe("eq.pending");
  expect(writes[0].params.get("id")).toBe("eq." + id);
  expect(sends.map(s => s.get("To")).sort()).toEqual(["+18055550101","+18055550102","+18055550103"]);
  expect(sends.find(s => s.get("To") === "+18055550101")?.get("MediaUrl")).toContain("confirmation-image");
  expect(sends.find(s => s.get("To") === "+18055550103")?.get("From")).toBe("+18057931853");
  for (const send of sends) {
    const row = writes.find(w => w.body.to_number === send.get("To"))!;
    expect(send.get("StatusCallback")).toBe(bookingCallbackUrl(row.body.id));
    expect(writes.some(w => w.params.get("id") === "eq." + row.body.id && w.body.status === "queued")).toBe(true);
  }
  expect(writes.at(-1)?.body.notifications_status).toBe("sent");
});

it.each([
  [{ send_customer_confirmation: false }, 2, "confirmation_off"],
  [{ meta: { customer_phone: "0000000000" } }, 2, "invalid_phone"],
  [{ start_at: "2010-01-01T00:00:00Z" }, 0, "past_appointment"],
  [{ status: "canceled" }, 0, "inactive_appointment"],
  [{ notify_staff: false }, 1, "staff_disabled"],
  [{ notify_staff: false, send_customer_confirmation: false }, 0, "staff_disabled"]
] as const)("honors eligibility and logs omissions %j", async (patch, count, reason) => {
  const { writes, sends } = intercept(patch);
  expect((await notify(request())).status).toBe(204);
  expect(sends).toHaveLength(count);
  expect(writes.some(w => w.body.status === "skipped" && w.body.error_code === reason)).toBe(true);
  expect(writes.at(-1)?.body.notifications_status).toBe(count ? "sent" : "skipped");
});

it("keeps successful staff sends and records only safe failure details", async () => {
  const { writes, sends } = intercept({}, true);
  expect((await notify(request())).status).toBe(502);
  expect((await notify(request())).status).toBe(204);
  expect(sends).toHaveLength(3);
  expect(writes.some(w => w.body.status === "failed" && w.body.error_code === "21211")).toBe(true);
  expect(writes.some(w => w.body.notifications_status === "failed")).toBe(true);
  expect(JSON.stringify(writes)).not.toContain("sensitive provider detail");
});

it("rejects forged delivery receipts and binds a signed failure to its SID and reservation", async () => {
  const { writes } = intercept();
  const url = bookingCallbackUrl(id);
  const form = new URLSearchParams({ MessageSid: sid, MessageStatus: "undelivered", ErrorCode: "30003" });
  const post = (sig: string) => callback(new Request(url, {
    method: "POST", body: form, headers: { "X-Twilio-Signature": sig }
  }));
  expect((await post("bad")).status).toBe(401);
  expect(writes).toHaveLength(0);
  expect((await post(twilioWebhookSignature(secret, url, form))).status).toBe(204);
  expect(writes[0].body).toEqual({ twilio_sid: sid, status: "undelivered", error_code: "30003" });
  expect(writes[0].params.get("id")).toBe("eq." + id);
  expect(writes[0].params.get("or")).toContain(`and(twilio_sid.eq.${sid},status.in.(sending,queued,sent))`);
  expect(writes[0].params.get("or")).toContain("and(twilio_sid.is.null,status.eq.failed,error_code.eq.outcome_unknown)");
});

it.each([
  [{ appointmentCustomer: { leadSource: "Yelp" } }, "Yelp"],
  [{ returnVisit: true, appointmentCustomer: { leadSource: "Yelp" } }, "Repeat Customer"],
  [{ bookingChannel: "Instagram" }, "Instagram"],
  [{}, "CRM"],
])("uses the appointment's source on the owner card only for %j", async (meta, source) => {
  const { OWNER_PHONE } = await import("@/lib/notify/owner-alert-routing");
  const { openReceipt } = await import("@/lib/notify/owner-receipt");
  vi.stubEnv("MIKE_805_APPOINTMENT_SMS_NUMBER", OWNER_PHONE);
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  vi.stubEnv("OWNER_RECEIPT_KEY", "a".repeat(64));
  const { sends } = intercept({ meta, send_customer_confirmation: false });
  expect((await notify(request())).status).toBe(204);
  const owner = sends.find(form => form.get("To") === OWNER_PHONE)!;
  expect(openReceipt(new URL(owner.get("MediaUrl")!).searchParams.get("v")!)).toMatchObject({ kind: "booking", source });
  expect(sends.find(form => form.get("To") !== OWNER_PHONE)?.has("MediaUrl")).toBe(false);
});
