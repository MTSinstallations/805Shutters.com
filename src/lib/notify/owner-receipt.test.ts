import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { GET } from "@/app/api/owner-receipt/route";
import { sendCalendarAssignmentSms } from "@/lib/crm/calendar-notifications";
import { OWNER_PHONE, OWNER_ALERT_FROM_PHONE } from "./owner-alert-routing";
import { openReceipt, ownerMessage, type OwnerReceipt } from "./owner-receipt";
import { stripeLabels } from "./render-receipt";
import { sendSms } from "./twilio";

const base = { name: "Sample Home", reference: "805-TEST" };
const samples = [
  { ...base, kind: "stripe", purpose: "deposit", amountCents: 230373, totalCents: 460745, balanceCents: 230372 },
  { ...base, kind: "stripe", purpose: "balance", amountCents: 230372, totalCents: 460745, balanceCents: 0 },
  { ...base, kind: "sold", signed: true, total: 4607.45, deposit: 2303.73, customerPhone: "8055550142",
    customerAddress: "11 Sample Road, Oxnard, CA 93030", week: "$25,180.97", month: "Unavailable" },
  { kind: "booking", name: "Sample Home", startAt: "2026-12-15T18:00:00Z", endAt: "2026-12-15T20:00:00Z",
    phone: "+18055550186", address: "814 Sample Lane, Camarillo, CA 93010", details: ["Assigned to Jessica"] },
  { kind: "booking", name: "Example", action: "rescheduled", startAt: "2026-12-16T18:00:00Z",
    previousStartAt: "2026-12-15T18:00:00Z", details: [] },
  { kind: "booking", name: "Example", action: "canceled", startAt: "2026-12-16T18:00:00Z", details: [] },
  { kind: "facebook", name: "Example", city: "Ventura", phone: "8055550142" },
  { kind: "question", name: "Example", question: "Do you have shades?", phone: "8055550142", page: "/shades/" },
  { kind: "weekly", period: "Mon, Dec 7–Sun, Dec 13, 2026", totalCents: 310420, monthCents: 4200000, count: 2, review: 1 },
  { kind: "reminders", date: "Sat, Dec 12", total: 1, rows: [["Example", "Send quote"]] },
] satisfies OwnerReceipt[];
beforeEach(() => {
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  vi.stubEnv("OWNER_RECEIPT_KEY", randomBytes(32).toString("hex"));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it.each(samples)("serves a small private PNG for $kind from an opaque snapshot", async receipt => {
  const input = ownerMessage(OWNER_PHONE, "fallback", receipt);
  expect(input.body).toBe(receipt.kind === "sold" ? "(805) 555-0142" : "");
  const url = new URL(input.mediaUrls![0]);
  expect(url.href).not.toMatch(/Sample|805-TEST|5550142/);
  expect(openReceipt(url.searchParams.get("v")!)).toEqual(receipt);
  const res = await GET(new Request(url));
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("image/png");
  expect(res.headers.get("cache-control")).toContain("no-store");
  const png = Buffer.from(await res.arrayBuffer());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(900);
  expect(png.length).toBeLessThan(500000);
});

it("rejects tampering, expiry and wrong keys", async () => {
  vi.useFakeTimers();
  const url = ownerMessage(OWNER_PHONE, "fallback", samples[0]).mediaUrls![0];
  const bad = url.slice(0, -6) + (url.at(-6) === "a" ? "b" : "a") + url.slice(-5);
  expect((await GET(new Request(bad))).status).toBe(404);
  const now = Date.now();
  vi.setSystemTime(now + 31 * 60000);
  expect((await GET(new Request(url))).status).toBe(404);
  vi.setSystemTime(now);
  vi.stubEnv("OWNER_RECEIPT_KEY", randomBytes(32).toString("hex"));
  expect((await GET(new Request(url))).status).toBe(404);
});

it("keeps SMS for other destinations, excessive input or missing configuration", () => {
  expect(ownerMessage("+18055550111", "text", samples[0])).toEqual({ body: "text" });
  expect(ownerMessage(OWNER_PHONE, "text", { kind: "facebook", name: "X".repeat(2000) })).toEqual({ body: "text" });
  expect(ownerMessage(OWNER_PHONE, "text", { kind: "booking", name: "Test", details: [],
    startAt: "2026-12-15T22:00:00Z", service: "X".repeat(361) })).toEqual({ body: "text" });
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "false");
  expect(ownerMessage(OWNER_PHONE, "text", samples[0])).toEqual({ body: "text" });
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  vi.stubEnv("OWNER_RECEIPT_KEY", "");
  expect(ownerMessage(OWNER_PHONE, "text", samples[0])).toEqual({ body: "text" });
});

it("uses the payment purpose and reserves paid-in-full for a recorded zero", () => {
  expect(stripeLabels("deposit", 123).subject).toBe("DEPOSIT RECEIVED");
  expect(stripeLabels("balance", 0).status).toBe("Paid in full");
  expect(stripeLabels("balance", null).status).toBe("Received");
  expect(stripeLabels("other", 100).subject).toBe("PAYMENT RECEIVED");
});

it("submits a single media-only message and never echoes a provider media URL error", async () => {
  vi.stubEnv("TWILIO_ACCOUNT_SID", "ACfixture");
  vi.stubEnv("TWILIO_AUTH_TOKEN", "test");
  vi.stubEnv("TWILIO_MESSAGING_SERVICE_SID", "MGfixture");
  const message = ownerMessage(OWNER_PHONE, "text", samples[0]);
  const post = vi.fn().mockResolvedValue(Response.json({ message: message.mediaUrls![0] }, { status: 500 }));
  vi.stubGlobal("fetch", post);
  const result = await sendSms({ to: OWNER_PHONE, ...message, ownerAlert: true, statusCallback: "https://example.test/status" });
  expect(result).toMatchObject({ uncertain: true, error: "Twilio error 500" });
  expect(post).toHaveBeenCalledTimes(1);
  const form = new URLSearchParams(post.mock.calls[0][1].body);
  expect(form.has("Body")).toBe(false);
  expect(form.get("From")).toBe(OWNER_ALERT_FROM_PHONE);
  expect(form.getAll("MediaUrl")).toEqual(message.mediaUrls);
  expect(form.get("StatusCallback")).toBe("https://example.test/status");
});

it("limits booking, reschedule and cancellation images to the owner", async () => {
  vi.stubEnv("MIKE_805_APPOINTMENT_SMS_NUMBER", OWNER_PHONE);
  vi.stubEnv("JESSICA_805_APPOINTMENT_SMS_NUMBER", "+18055550110");
  const sender = vi.fn().mockResolvedValue({ sent: true, sid: "MMfixture" });
  const appointment = { assignedTo: "Jessica", title: "Sample Home consultation",
    productInterest: "honeycomb shades",
    startAt: "2026-12-15T18:00:00Z", endAt: "2026-12-15T19:00:00Z" };
  await sendCalendarAssignmentSms(appointment, sender);
  expect(sender.mock.calls[0][0].mediaUrls).toBeUndefined();
  expect(sender.mock.calls[1][0].mediaUrls).toHaveLength(1);
  const created = new URL(sender.mock.calls[1][0].mediaUrls[0]);
  expect(openReceipt(created.searchParams.get("v")!)).toMatchObject({
    service: "honeycomb shades", details: ["Assigned to Jessica"],
  });
  for (const action of ["rescheduled", "canceled"] as const) {
    const previousStartAt = "2026-12-14T19:00:00Z";
    await sendCalendarAssignmentSms({ ...appointment, action, previousStartAt }, sender);
    expect(sender.mock.calls.at(-2)![0].mediaUrls).toBeUndefined();
    const url = new URL(sender.mock.calls.at(-1)![0].mediaUrls[0]);
    expect(openReceipt(url.searchParams.get("v")!)).toMatchObject({ action, previousStartAt, startAt: appointment.startAt,
      details: ["Assigned to Jessica", "honeycomb shades"] });
  }
  await sendCalendarAssignmentSms({ ...appointment, action: "rescheduled" }, sender);
  expect(sender.mock.calls.at(-1)![0].mediaUrls).toBeUndefined();
});

it("grows the light lead and question designs without clipping long fields", async () => {
  for (const card of [
    { kind: "facebook", name: "Alexandra Christopher Montgomery", city: "San Luis Obispo, CA" },
    { kind: "question", name: "Alexandra Christopher Montgomery", phone: "+18055550131",
      page: "/shades/", question: "Is a motorized shade available? ".repeat(9) },
  ] satisfies OwnerReceipt[]) {
    const msg = ownerMessage(OWNER_PHONE, "fallback", card);
    const response = await GET(new Request(msg.mediaUrls![0]));
    expect(response.status).toBe(200);
    const png = Buffer.from(await response.arrayBuffer());
    expect(png.readUInt32BE(20)).toBeGreaterThan(695);
  }
});

it("omits the overlapping owner assignment when the dedicated booking alert covers Mike", async () => {
  vi.stubEnv("MIKE_805_APPOINTMENT_SMS_NUMBER", OWNER_PHONE);
  vi.stubEnv("JESSICA_805_APPOINTMENT_SMS_NUMBER", "+18055550110");
  const sender = vi.fn().mockResolvedValue({ sent: true, sid: "SMfixture" });
  await sendCalendarAssignmentSms({
    assignedTo: "Jessica", title: "Sample consultation", bookingChannel: "Instagram", separateOwnerAlertTo: OWNER_PHONE,
    startAt: "2031-12-15T18:00:00Z", endAt: "2031-12-15T19:00:00Z",
  }, sender);
  expect(sender).toHaveBeenCalledTimes(1);
  expect(sender.mock.calls[0][0].to).toBe("+18055550110");
  expect(sender.mock.calls[0][0].mediaUrls).toBeUndefined();
});
