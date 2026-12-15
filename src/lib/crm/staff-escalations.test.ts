import { OWNER_PHONE } from "@/lib/notify/owner-alert-routing";
import { openReceipt } from "@/lib/notify/owner-receipt";
import { getSupabaseServiceClient } from "@/lib/supabase-server";
import type { SupabaseClient } from "@supabase/supabase-js";
vi.mock("@/lib/supabase-server", () => ({ getSupabaseServiceClient: vi.fn() }));

import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync } from "node:fs";
import { handleStaffEscalations } from "./staff-escalations";
import { escalationText } from "./staff-escalation-message";
import { GET } from "@/app/api/cron/escalations/route";
import type { StaffAlertDeps, StaffAlertRecord, StaffAlertStore } from "./staff-alert";
import { emptyStaffTextContext, type StaffTextContext } from "./staff-text-policy";

const candidate = {
  job_id: "00000000-0000-4000-8000-000000000001", quote_id: "00000000-0000-4000-8000-000000000002",
  customer: "Ada", job_number: "805-100", event_type: "quote_not_sent_24h" as const, open_hours: 25,
};
function request(token?: string) {
  return new NextRequest("https://www.805shutters.com/api/cron/escalations/", { headers: token ? { authorization: `Bearer ${token}` } : {} });
}
const openContext = (): StaffTextContext => ({
  ...emptyStaffTextContext(),
  historyLoaded: true,
  paymentsLoaded: true,
  bookkeepingLoaded: true,
  intakeLoaded: true,
  vendorLoaded: true,
  noticesLoaded: true,
  jobs: [
    { jobId: candidate.job_id, phone: "8055550100", email: null, customerName: "Ada", address: null, depositPaid: 0 },
    { jobId: "00000000-0000-4000-8000-000000000009", phone: "8055550199", email: null, customerName: "Grace", address: null, depositPaid: 0 },
  ],
  quotes: [{
    quoteId: "00000000-0000-4000-8000-000000000099",
    jobId: "00000000-0000-4000-8000-000000000009",
    status: "sold",
    soldAt: "2026-01-01T00:00:00.000Z",
    phone: "8055550199",
  }],
});
function harness() {
  const enqueueEscalation = vi.fn(async (row) => ({ ...row, id: "alert-id", created_at: "2026-01-16T04:00:00Z", deliver_at: "2026-01-16T15:00:00Z" }) as StaffAlertRecord);
  const insert = vi.fn(async (row) => ({ ...row, id: "digest-id", created_at: "2026-01-16T04:00:00Z" }) as StaffAlertRecord);
  const store = { enqueueEscalation, claimEscalation: vi.fn(), insert } as unknown as StaffAlertStore;
  const deps: StaffAlertDeps = {
    env: {
      CRON_SECRET: "cron-test",
      STAFF_TEXT_ALERTS_ENABLED: "true",
      STAFF_TEXT_ALERTS_GOLIVE_AT: "2020-01-01T00:00:00.000Z",
      STAFF_TEXT_ALERTS_MAX_PER_RUN: "20",
      MIKE_805_SALES_SMS_NUMBER: "+18055550101",
      JESSICA_805_SALES_SMS_NUMBER: "+18055550102",
    },
    now: () => new Date("2026-01-16T04:00:00Z"),
    store,
    send: vi.fn(),
  };
  return { deps, enqueueEscalation, insert };
}
afterEach(() => vi.unstubAllEnvs());
it("guards the real route and schedules an hourly trailing-slash URL", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect((await GET(request())).status).toBe(503);
  vi.stubEnv("CRON_SECRET", "cron-test");
  expect((await GET(request())).status).toBe(401);
  expect((await GET(request("wrong"))).status).toBe(401);
  const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };
  expect(config.crons).toEqual([
    { path: "/api/cron/update-needed/", schedule: "0 0,1 * * *" },
    { path: "/api/cron/weekly-sales/", schedule: "0 0,1 * * 1" },
    { path: "/api/cron/escalations/", schedule: "0 * * * *" },
    { path: "/api/cron/signed-quote-sms/", schedule: "*/2 * * * *" },
    { path: "/api/cron/appointment-reminders/", schedule: "0 2,3 * * *" },
    { path: "/api/cron/order-cogs/", schedule: "*/10 * * * *" },
    { path: "/api/cron/google-contacts/", schedule: "*/5 * * * *" },
    { path: "/api/cron/indexnow", schedule: "45 18 * * 1" },
    { path: "/api/cron/booking-outbox/", schedule: "* * * * *" },
    { path: "/api/cron/installer-delivery/", schedule: "*/3 * * * *" },
    { path: "/api/cron/customer-signed-contract-email/", schedule: "*/3 * * * *" },
    { path: "/api/cron/in-house-payments/", schedule: "17 * * * *" },
    { path: "/api/cron/staff-alerts/", schedule: "0 14,15 * * *" },
  ]);
});
it("does not query CRM before authorization", async () => {
  const { deps } = harness();
  const load = vi.fn();
  expect((await handleStaffEscalations(request("wrong"), deps, load)).status).toBe(401);
  expect(load).not.toHaveBeenCalled();
});
it("queues a fresh unsold quote and a separate sold order without needing the bot token", async () => {
  const { deps, enqueueEscalation } = harness();
  const order = {
    ...candidate,
    job_id: "00000000-0000-4000-8000-000000000009",
    quote_id: "00000000-0000-4000-8000-000000000099",
    event_type: "order_not_entered_24h" as const,
    customer: "Grace",
  };
  const response = await handleStaffEscalations(request("cron-test"), deps, async () => [candidate, order], openContext);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ held: 2, delivered: 0, failed: 0 });
  expect(enqueueEscalation).toHaveBeenCalledTimes(2);
  expect(enqueueEscalation.mock.calls.map(([row]) => row.event_type)).toEqual(["quote_not_sent_24h", "order_not_entered_24h"]);
  expect(deps.send).not.toHaveBeenCalled();
});
it("caps one run at 3 Twilio messages, so two recipients get one item", async () => {
  const { deps, enqueueEscalation } = harness();
  deps.env.STAFF_TEXT_ALERTS_MAX_PER_RUN = "3";
  const rows = [0, 1, 2, 3].map((index) => ({
    ...candidate,
    job_id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    quote_id: null,
    customer: `Customer ${index}`,
    job_number: `805-${index}`,
  }));
  const jobs = rows.map((row, index) => ({
    jobId: row.job_id,
    phone: `80555501${index}${index}`,
    email: null,
    customerName: row.customer,
    address: null,
    depositPaid: 0,
  }));
  const response = await handleStaffEscalations(request("cron-test"), deps, async () => rows, async () => ({
    ...openContext(),
    jobs,
    quotes: [],
  }));
  expect(response.status).toBe(200);
  expect(enqueueEscalation).toHaveBeenCalledTimes(1);
  expect(deps.send).not.toHaveBeenCalled();
});
it("stays paused when the kill switch is off and does not read the queue", async () => {
  const { deps, enqueueEscalation } = harness();
  delete deps.env.STAFF_TEXT_ALERTS_ENABLED;
  const load = vi.fn();
  const response = await handleStaffEscalations(request("cron-test"), deps, load);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ status: "paused", sent: 0, held: 0 });
  expect(load).not.toHaveBeenCalled();
  expect(enqueueEscalation).not.toHaveBeenCalled();
  expect(deps.send).not.toHaveBeenCalled();
});
it("skips PAUSED recipients without sending or enqueueing", async () => {
  const { deps, enqueueEscalation } = harness();
  deps.env.MIKE_805_SALES_SMS_NUMBER = "PAUSED";
  deps.env.JESSICA_805_SALES_SMS_NUMBER = "PAUSED";
  const load = vi.fn();
  const response = await handleStaffEscalations(request("cron-test"), deps, load);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ status: "disabled" });
  expect(load).not.toHaveBeenCalled();
  expect(enqueueEscalation).not.toHaveBeenCalled();
});
it("reports database failure without disclosing its response", async () => {
  const { deps } = harness();
  const response = await handleStaffEscalations(request("cron-test"), deps, async () => { throw new Error("sensitive database details"); });
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "Staff escalation lookup failed." });
});
it("reports enqueue failure, so an unavailable migration cannot look like a successful cron", async () => {
  const { deps, enqueueEscalation } = harness();
  enqueueEscalation.mockRejectedValue(new Error("missing migration"));
  const response = await handleStaffEscalations(request("cron-test"), deps, async () => [candidate], openContext);
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ checked: 1, failed: 1 });
});

it("preserves alphanumeric 805 numbers and links jobs without a quote to tracking", () => {
  expect(escalationText({ ...candidate, job_number: "805-K7Q" })).toContain("| 805-K7Q |");
  const message = escalationText({ ...candidate, quote_id: null, job_number: "805-JOB-a8e21b4f" });
  expect(message).toContain("| 805-JOB-a8e21b4f |");
  expect(message).toContain(`https://www.805shutters.com/crm/job/${candidate.job_id}`);
});

it("does not treat a phone number as an 805 job label", () => {
  const message = escalationText({ ...candidate, job_number: "805-555-1234" });
  expect(message).not.toContain("805-555-1234");
});

it("keeps Unicode whitespace out of otherwise valid quote labels", () => {
  const message = escalationText({ ...candidate, job_number: "805-0\u2007574" });
  expect(message).toMatch(/^[\x00-\x7f]+$/);
  expect(message).not.toContain("805-0\u2007574");
});

function dailyHarness() {
  const { deps, enqueueEscalation } = harness();
  vi.stubEnv("OWNER_RECEIPTS_ENABLED", "true");
  vi.stubEnv("OWNER_RECEIPT_KEY", "a".repeat(64));
  Object.assign(deps.env, {
    MIKE_805_SALES_SMS_NUMBER: OWNER_PHONE, JESSICA_805_SALES_SMS_NUMBER: "",
    OWNER_RECEIPTS_ENABLED: "true", TWILIO_805_ACCOUNT_SID: "AC" + "1".repeat(32),
    TWILIO_805_MESSAGING_SERVICE_SID: "MG60d4" + "a".repeat(28), TWILIO_805_AUTH_TOKEN: "test",
    TWILIO_805_FROM_PHONE: "+18055550123",
  });
  deps.store!.claimDue = async () => [];
  const send = vi.fn().mockResolvedValue({ ok: true, sid: "MM-test" });
  deps.send = send;
  const claims = new Set<string>();
  const insert = vi.fn(async ({ id }: { id: string }) => {
    if (claims.has(id)) return { error: { code: "23505" } };
    claims.add(id);
    return { error: null };
  });
  vi.mocked(getSupabaseServiceClient).mockReturnValue({ from: () => ({
    insert, update: () => ({ eq: async () => ({ error: null }) }),
  }) } as unknown as SupabaseClient);
  const run = async (at: string, rows = [candidate], context = openContext()) =>
    handleStaffEscalations(request("cron-test"), { ...deps, now: () => new Date(at) }, async () => rows, () => context);
  return { run, send, insert, enqueueEscalation, deps };
}

it.each(["2026-12-13T01:00:00Z", "2026-07-13T00:00:00Z"])("claims only one 5pm owner list at %s even on concurrent runs", async at => {
  const { run, send, enqueueEscalation } = dailyHarness();
  await Promise.all([run(at), run(at)]);
  expect(send).toHaveBeenCalledTimes(1);
  expect(enqueueEscalation).not.toHaveBeenCalled();
  const message = send.mock.calls[0][0];
  expect(message.to).toBe(OWNER_PHONE);
  const url = new URL(message.mediaUrls[0]);
  expect(openReceipt(url.searchParams.get("v")!)).toMatchObject({ kind: "reminders", rows: [["Ada", "Send quote"]] });
  await run(new Date(Date.parse(at) + 86400000).toISOString());
  expect(send).toHaveBeenCalledTimes(2);
});

it("stays silent outside 5pm, for empty, resolved or unverified work, while paused and at a zero cap", async () => {
  const { run, send, insert, deps } = dailyHarness();
  const at = "2026-12-13T01:00:00Z";
  await run("2026-12-13T00:59:59Z");
  await run("2026-12-13T02:00:00Z");
  await run(at, []);
  await run(at, [candidate], emptyStaffTextContext());
  const resolved = openContext();
  resolved.quotes.push({ quoteId: candidate.quote_id, jobId: candidate.job_id, sentAt: at });
  await run(at, [candidate], resolved);
  deps.env.STAFF_TEXT_ALERTS_MAX_PER_RUN = "0";
  await run(at);
  deps.env.STAFF_TEXT_ALERTS_MAX_PER_RUN = "3";
  deps.env.STAFF_TEXT_ALERTS_ENABLED = "false";
  await run(at);
  expect(send).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
});

it("keeps an uncertain send reserved for the day", async () => {
  const { run, send } = dailyHarness();
  send.mockRejectedValueOnce(new Error("timeout"));
  const at = "2026-12-13T01:00:00Z";
  expect((await run(at)).status).toBe(503);
  await run(at);
  expect(send).toHaveBeenCalledTimes(1);
});

it("combines a large backlog in one image and accounts for all remaining items", async () => {
  const { reminderCard } = await import("./owner-reminders");
  const { ownerMessage } = await import("@/lib/notify/owner-receipt");
  const { GET: imageRoute } = await import("@/app/api/owner-receipt/route");
  dailyHarness();
  const events = ["quote_not_sent_24h", "order_not_entered_24h", "deposit_missing_24h", "shipping_unconfirmed_24h"];
  const items = Array.from({ length: 212 }, (_, i) => ({
    customer: "Alexandra Christopher Montgomery", eventType: events[i % 4],
    jobId: String(i), jobNumber: "805 job", quoteId: null, openHours: 48, openedAt: "2026-12-10T00:00:00Z",
  }));
  const card = reminderCard(items, new Date("2026-12-13T01:00:00Z"));
  expect(card.total).toBe(212);
  expect(card.rows).toHaveLength(20);
  expect(card.rows.slice(16).every(([name]) => name === "49 more in CRM")).toBe(true);
  const msg = ownerMessage(OWNER_PHONE, "fallback", card);
  expect(msg.mediaUrls).toHaveLength(1);
  const response = await imageRoute(new Request(msg.mediaUrls![0]));
  expect(response.status).toBe(200);
  expect((await response.arrayBuffer()).byteLength).toBeLessThan(500000);
});
