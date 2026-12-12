import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { DEDICATED_805_STAFF_SMS_FROM, DEDICATED_805_STAFF_SMS_SERVICE_SID, dedicatedAccountMatches } from "@/lib/notify/agent-staff-sms";
import { OWNER_ALERT_FROM_PHONE } from "@/lib/notify/owner-alert-routing";
import { GET } from "@/app/api/cron/staff-alerts/route";
import { POST } from "@/app/api/crm/staff-alert/route";
import {
  deliverHeldStaffAlerts,
  handleStaffAlert,
  send805TwilioSms,
  staffAlertClaimIsOpen,
  staffAlertCountsTowardDedupe,
  STAFF_ALERT_CLAIM_LEASE_MS,
  isPacificQuietHours, nextPacificSevenAm,
  type NewStaffAlert,
  type StaffAlertDeps,
  type StaffAlertRecord,
  type StaffAlertStore,
} from "./staff-alert";

const TOKEN = "bot-token";
const ACCOUNT = `AC${"4".repeat(32)}`;
const SERVICE = `MG60d4${"a".repeat(28)}`;
const FROM = "+18055550199";
const MIKE = "+18055550101";
const JESSICA = "+18055550102";
const SHARED_ACCOUNT = `AC${"2".repeat(32)}`;
const SHARED_SERVICE = `MG${"3".repeat(32)}`;
const TEXT = "805 ALERT | Ada Lovelace | 805-100 | missing: color, width | from quote-bot";

const alertBody = {
  customer: "Ada Lovelace",
  job_number: "805-100",
  missing: ["color", "width"],
  from_bot: "quote-bot",
  event_type: "measure_missing",
};

function request(body: unknown, token?: string, url = "https://www.805shutters.com/api/crm/staff-alert/") {
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

function createMemoryStore(now: () => Date): StaffAlertStore & { rows: StaffAlertRecord[] } {
  const rows: StaffAlertRecord[] = [];
  const clone = (row: StaffAlertRecord): StaffAlertRecord => ({
    ...row,
    missing: [...row.missing],
    twilio_sids: [...row.twilio_sids],
    recipient_phones: [...row.recipient_phones],
  });
  return {
    rows,
    async findRecent(dedupeKey, sinceIso) {
      const since = Date.parse(sinceIso);
      const found = rows.find((row) => row.dedupe_key === dedupeKey && Date.parse(row.created_at) >= since && staffAlertCountsTowardDedupe(row.status));
      return found ? clone(found) : null;
    },
    async insert(row: NewStaffAlert) {
      const saved: StaffAlertRecord = {
        ...row,
        id: randomUUID(),
        created_at: now().toISOString(),
        missing: [...row.missing],
        twilio_sids: [...row.twilio_sids],
        recipient_phones: [...row.recipient_phones],
      };
      rows.push(saved);
      return clone(saved);
    },
    async enqueueEscalation(row) {
      const blocked = rows.some((alert) => alert.job_id === row.job_id && alert.event_type === row.event_type && (alert.status === "held" || alert.status === "sent"));
      if (blocked) return null;
      return this.insert({ ...row, deliver_at: (isPacificQuietHours(now()) ? nextPacificSevenAm(now()) : now()).toISOString() });
    },
    async claimEscalation(id) {
      const row = rows.find((r) => r.id === id && r.status === "held" && !staffAlertClaimIsOpen(r, now()));
      if (!row || isPacificQuietHours(now())) return null;
      row.claim_token = randomUUID();
      row.claimed_at = now().toISOString();
      row.lease_until = new Date(now().getTime() + STAFF_ALERT_CLAIM_LEASE_MS).toISOString();
      return clone(row);
    },
    async claimDue(limit) {
      const due = rows
        .filter((row) => row.status === "held" && row.deliver_at && !staffAlertClaimIsOpen(row, now()) && Date.parse(row.deliver_at) <= now().getTime())
        .sort((left, right) => (left.deliver_at || "").localeCompare(right.deliver_at || "") || left.id.localeCompare(right.id))
        .slice(0, limit);
      const claimedAt = now().toISOString();
      const leaseUntil = new Date(now().getTime() + STAFF_ALERT_CLAIM_LEASE_MS).toISOString();
      for (const row of due) {
        row.claim_token = randomUUID();
        row.claimed_at = claimedAt;
        row.lease_until = leaseUntil;
      }
      return due.map(clone);
    },
    async finish(id, claimToken, patch) {
      const row = rows.find((item) => item.id === id && item.claim_token === claimToken && item.status === "held");
      if (!row) return false;
      row.status = patch.status;
      row.sent_at = patch.sent_at;
      row.twilio_sids = [...patch.twilio_sids];
      row.error = patch.error;
      if (patch.recipient_phones) row.recipient_phones = [...patch.recipient_phones];
      return true;
    },
    async findByReplyCode(code, phone) {
      const found = rows.find((row) => row.reply_code === code && row.status === "sent" && row.recipient_phones.includes(phone));
      return found ? clone(found) : null;
    },
    async findLatestOpenCustomerEmail(phone, sinceIso) {
      const since = Date.parse(sinceIso);
      const found = rows.find((row) =>
        row.event_type === "customer_email"
        && row.status === "sent"
        && !row.answered_at
        && !!row.sent_at
        && Date.parse(row.sent_at) >= since
        && row.recipient_phones.includes(phone));
      return found ? clone(found) : null;
    },
    async markAnswered(id, answeredBy, answeredAt) {
      const row = rows.find((item) => item.id === id && !item.answered_at);
      if (!row) return false;
      row.answered_at = answeredAt;
      row.answered_by = answeredBy;
      return true;
    },
  };
}

function harness(at = "2026-01-16T18:00:00.000Z") {
  const clock = { now: new Date(at) };
  const store = createMemoryStore(() => clock.now);
  const env = {
    STAFF_ALERT_BOT_TOKEN: TOKEN,
    TWILIO_805_ACCOUNT_SID: ACCOUNT,
    TWILIO_805_AUTH_TOKEN: "test-token",
    TWILIO_805_MESSAGING_SERVICE_SID: SERVICE,
    TWILIO_805_FROM_PHONE: FROM,
    MIKE_805_SALES_SMS_NUMBER: MIKE,
    JESSICA_805_SALES_SMS_NUMBER: JESSICA,
    VOICE_805_STAFF_SMS_ACCOUNT_SID: `AC${"8".repeat(32)}`,
    VOICE_805_STAFF_SMS_AUTH_TOKEN: "voice-token",
    VOICE_805_STAFF_SMS_MESSAGING_SERVICE_SID: DEDICATED_805_STAFF_SMS_SERVICE_SID,
    VOICE_805_STAFF_SMS_FROM: DEDICATED_805_STAFF_SMS_FROM,
    TWILIO_ACCOUNT_SID: SHARED_ACCOUNT,
    TWILIO_AUTH_TOKEN: "shared-token",
    TWILIO_MESSAGING_SERVICE_SID: SHARED_SERVICE,
    TWILIO_FROM_PHONE: OWNER_ALERT_FROM_PHONE,
    STAFF_TEXT_ALERTS_ENABLED: "true",
    STAFF_TEXT_ALERTS_GOLIVE_AT: "2020-01-01T00:00:00.000Z",
    STAFF_TEXT_ALERTS_MAX_PER_RUN: "20",
  };
  const deps: StaffAlertDeps = {
    now: () => clock.now,
    env,
    store,
    send: send805TwilioSms,
    confirmStaffText: async () => "text",
  };
  return { clock, store, env, deps };
}

function twilioOk() {
  let n = 0;
  const fetch = vi.fn(async (_url: string, init: { headers: { Authorization: string }; body: string }) => {
    n += 1;
    return new Response(JSON.stringify({ sid: `SM${n}`, status: "queued" }), { status: 201 });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/crm/staff-alert auth", () => {
  it("returns 503 when the bot token is unset", async () => {
    vi.stubEnv("STAFF_ALERT_BOT_TOKEN", "");
    const response = await POST(request(alertBody, TOKEN));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "Staff alert token is not configured." });
  });

  it("returns 401 for a bad token", async () => {
    vi.stubEnv("STAFF_ALERT_BOT_TOKEN", TOKEN);
    const response = await POST(request(alertBody, "wrong-token"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  it("accepts a good token and then validates the body", async () => {
    vi.stubEnv("STAFF_ALERT_BOT_TOKEN", TOKEN);
    const response = await POST(request({ customer: "Ada" }, TOKEN));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "job_number is required." });
  });
});

describe("staff alert validation and event policy", () => {
  it("rejects an incomplete body", async () => {
    const { deps, store } = harness();
    const cases: Array<[unknown, string]> = [
      [{}, "customer is required."],
      [{ customer: "  " }, "customer is required."],
      [{ customer: "Ada" }, "job_number is required."],
      [{ customer: "Ada", job_number: "805-100" }, "from_bot is required."],
      [{ customer: "Ada", job_number: "805-100", from_bot: "quote-bot" }, "event_type is required."],
      [{ customer: "Ada", job_number: "805-100", from_bot: "quote-bot", event_type: "measure_missing" }, "missing is required."],
      [{ ...alertBody, missing: 4 }, "missing must be a string or an array of strings."],
      [{ ...alertBody, missing: [1] }, "missing must be a string or an array of strings."],
      [{ ...alertBody, missing: ["  "] }, "missing must be a string or an array of strings."],
      [[], "A JSON object is required."],
    ];
    for (const [body, error] of cases) {
      const response = await handleStaffAlert(request(body, TOKEN), deps);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error });
    }
    expect(store.rows).toEqual([]);
  });

  it.each(["sale", "sold", "quote_sold", "contract_signed", "signed", "signing", "signature", "accepted", "Contract Signed"])(
    "rejects %s and logs it",
    async (eventType) => {
      const { deps, store } = harness("2026-01-16T04:00:00.000Z");
      const fetch = twilioOk();
      const response = await handleStaffAlert(request({ ...alertBody, event_type: eventType }, TOKEN), deps);
      expect(response.status).toBe(422);
      expect(await response.json()).toMatchObject({ status: "rejected", error: "Sale and contract-signing events are not texted." });
      expect(store.rows.map((row) => row.status)).toEqual(["rejected"]);
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each(["sale_payment", "payment_sale", "sale_and_payment", "payment"])(
    "sends %s as a payment alert",
    async (eventType) => {
      const { deps, store } = harness();
      const fetch = twilioOk();
      const response = await handleStaffAlert(request({ ...alertBody, event_type: eventType }, TOKEN), deps);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status: "sent" });
      expect(store.rows[0]?.status).toBe("sent");
      expect(store.rows[0]?.event_type).toBe(eventType);
      expect(fetch).toHaveBeenCalledTimes(2);
    },
  );

  it("allows a payment event", async () => {
    const { deps, store } = harness();
    const fetch = twilioOk();
    const response = await handleStaffAlert(request({ ...alertBody, event_type: "payment_received" }, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "sent" });
    expect(store.rows[0]?.status).toBe("sent");
    expect(store.rows[0]?.event_type).toBe("payment_received");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("staff alert delivery", () => {
  it("sends the exact text to both staff numbers through the 805 Twilio account", async () => {
    const { deps } = harness();
    const fetch = twilioOk();
    const sent = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(sent.status).toBe(200);
    expect(await sent.json()).toMatchObject({ status: "sent", sids: ["SM1", "SM2"] });
    expect(fetch).toHaveBeenCalledTimes(2);
    const calls = fetch.mock.calls.map((call) => ({
      url: String(call[0]),
      auth: call[1].headers.Authorization,
      form: new URLSearchParams(call[1].body),
    }));
    expect(calls.map((call) => call.form.get("To"))).toEqual([MIKE, JESSICA]);
    for (const call of calls) {
      expect(call.form.get("Body")).toBe(TEXT);
      expect(call.form.get("From")).toBe(FROM);
      expect(call.form.get("From")).not.toBe(OWNER_ALERT_FROM_PHONE);
      expect(call.form.get("MessagingServiceSid")).toBe(SERVICE);
      expect(call.url).toContain(`/Accounts/${ACCOUNT}/`);
      expect(call.url).not.toContain(SHARED_ACCOUNT);
      expect(call.auth).toBe(`Basic ${Buffer.from(`${ACCOUNT}:test-token`).toString("base64")}`);
      expect(call.auth).not.toContain("shared-token");
      expect(call.auth).not.toContain("voice-token");
      expect(call.url).not.toContain(`AC${"8".repeat(32)}`);
    }
  });

  it("does not fall back to the generic Twilio account when 805 credentials are missing", async () => {
    const { deps, store, env } = harness();
    env.TWILIO_805_ACCOUNT_SID = "";
    env.TWILIO_805_AUTH_TOKEN = "";
    env.TWILIO_805_MESSAGING_SERVICE_SID = "";
    env.TWILIO_805_FROM_PHONE = "";
    env.VOICE_805_STAFF_SMS_ACCOUNT_SID = "";
    env.VOICE_805_STAFF_SMS_AUTH_TOKEN = "";
    env.VOICE_805_STAFF_SMS_MESSAGING_SERVICE_SID = "";
    env.VOICE_805_STAFF_SMS_FROM = "";
    vi.stubEnv("TWILIO_ACCOUNT_SID", SHARED_ACCOUNT);
    vi.stubEnv("TWILIO_AUTH_TOKEN", "shared-token");
    vi.stubEnv("TWILIO_MESSAGING_SERVICE_SID", SHARED_SERVICE);
    vi.stubEnv("TWILIO_FROM_PHONE", OWNER_ALERT_FROM_PHONE);
    const fetch = twilioOk();
    const response = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: "failed", error: "805 Twilio credentials are not configured." });
    expect(store.rows[0]?.status).toBe("failed");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses the shared owner-alert sender and a messaging service outside the 805 prefix", async () => {
    const fetch = twilioOk();
    const sharedSender = harness();
    sharedSender.env.TWILIO_805_FROM_PHONE = OWNER_ALERT_FROM_PHONE;
    const sender = await handleStaffAlert(request(alertBody, TOKEN), sharedSender.deps);
    expect(sender.status).toBe(503);
    expect(sharedSender.store.rows[0]?.error).toBe("805 Twilio sender is not allowed.");

    const sharedService = harness();
    sharedService.env.TWILIO_805_MESSAGING_SERVICE_SID = SHARED_SERVICE;
    const service = await handleStaffAlert(request(alertBody, TOKEN), sharedService.deps);
    expect(service.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("uses the dedicated voice staff account only when TWILIO_805 is unset", async () => {
    const blocked = harness();
    blocked.env.TWILIO_805_ACCOUNT_SID = "";
    blocked.env.TWILIO_805_AUTH_TOKEN = "";
    blocked.env.TWILIO_805_MESSAGING_SERVICE_SID = "";
    blocked.env.TWILIO_805_FROM_PHONE = "";
    const fetch = twilioOk();
    const response = await handleStaffAlert(request(alertBody, TOKEN), blocked.deps);
    expect(response.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();

    const explicit = harness();
    explicit.env.TWILIO_805_FROM_PHONE = OWNER_ALERT_FROM_PHONE;
    const refused = await handleStaffAlert(request(alertBody, TOKEN), explicit.deps);
    expect(refused.status).toBe(503);
    expect(explicit.store.rows[0]?.error).toBe("805 Twilio sender is not allowed.");
    expect(fetch).not.toHaveBeenCalled();
  });

  const dedicatedVoiceAccount = process.env.VOICE_805_STAFF_SMS_ACCOUNT_SID_FIXTURE || "";
  it.skipIf(!dedicatedVoiceAccount || !dedicatedAccountMatches(dedicatedVoiceAccount))("sends with the voice staff account when TWILIO_805 is unset", async () => {
    const { deps, env } = harness();
    env.TWILIO_805_ACCOUNT_SID = "";
    env.TWILIO_805_AUTH_TOKEN = "";
    env.TWILIO_805_MESSAGING_SERVICE_SID = "";
    env.TWILIO_805_FROM_PHONE = "";
    env.VOICE_805_STAFF_SMS_ACCOUNT_SID = dedicatedVoiceAccount;
    env.VOICE_805_STAFF_SMS_AUTH_TOKEN = "voice-token";
    env.VOICE_805_STAFF_SMS_MESSAGING_SERVICE_SID = DEDICATED_805_STAFF_SMS_SERVICE_SID;
    env.VOICE_805_STAFF_SMS_FROM = DEDICATED_805_STAFF_SMS_FROM;
    const fetch = twilioOk();
    const response = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(response.status).toBe(200);
    const call = fetch.mock.calls[0];
    expect(String(call?.[0])).toContain(`/Accounts/${dedicatedVoiceAccount}/`);
    expect(String(call?.[0])).not.toContain(SHARED_ACCOUNT);
    expect(new URLSearchParams(call?.[1].body).get("From")).toBe(DEDICATED_805_STAFF_SMS_FROM);
    expect(new URLSearchParams(call?.[1].body).get("From")).not.toBe(OWNER_ALERT_FROM_PHONE);
  });

  it("skips a normalized duplicate inside 24 hours and sends again after the window", async () => {
    const { deps, store, clock } = harness("2026-01-16T18:00:00.000Z");
    const fetch = twilioOk();
    const first = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(first.status).toBe(200);
    clock.now = new Date("2026-01-17T18:00:00.000Z");
    const duplicate = await handleStaffAlert(request({
      customer: "  ada   lovelace ",
      job_number: "805-100",
      missing: ["Width", "color"],
      from_bot: "quote-bot",
      event_type: "Measure Missing",
    }, TOKEN), deps);
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toMatchObject({ status: "deduped" });
    expect(store.rows.map((row) => row.status)).toEqual(["sent", "deduped"]);
    clock.now = new Date("2026-01-17T18:00:01.000Z");
    const again = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(again.status).toBe(200);
    expect(await again.json()).toMatchObject({ status: "sent" });
    expect(fetch).toHaveBeenCalledTimes(4);
  });
});

describe("quiet hours", () => {
  const heldUntil = async (at: string, deliverAt: string) => {
    const { deps, store } = harness(at);
    const fetch = twilioOk();
    const response = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "held", deliver_at: deliverAt });
    expect(store.rows[0]).toMatchObject({ status: "held", deliver_at: deliverAt });
    expect(fetch).not.toHaveBeenCalled();
  };

  it("holds 8:00 PM Pacific until the next 7:00 AM", async () => {
    await heldUntil("2026-01-16T04:00:00.000Z", "2026-01-16T15:00:00.000Z");
  });

  it("holds 11:00 PM Pacific until the next 7:00 AM", async () => {
    await heldUntil("2026-01-16T07:00:00.000Z", "2026-01-16T15:00:00.000Z");
  });

  it("holds 6:59 AM Pacific until 7:00 AM the same morning", async () => {
    await heldUntil("2026-01-16T14:59:00.000Z", "2026-01-16T15:00:00.000Z");
  });

  it("sends at 7:00 AM Pacific", async () => {
    const { deps, store } = harness("2026-01-16T15:00:00.000Z");
    const fetch = twilioOk();
    const response = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "sent" });
    expect(store.rows[0]?.status).toBe("sent");
    expect(store.rows[0]?.deliver_at).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("keeps 7:00 AM on the spring-forward and fall-back mornings", async () => {
    await heldUntil("2026-03-08T04:00:00.000Z", "2026-03-08T14:00:00.000Z");
    const springSend = harness("2026-03-08T14:00:00.000Z");
    const fetch = twilioOk();
    const sent = await handleStaffAlert(request(alertBody, TOKEN), springSend.deps);
    expect(sent.status).toBe(200);
    expect(await sent.json()).toMatchObject({ status: "sent" });
    await heldUntil("2026-11-01T03:00:00.000Z", "2026-11-01T15:00:00.000Z");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("held staff alert cron", () => {
  it("delivers a held alert once", async () => {
    const { deps, store, clock } = harness("2026-01-16T04:00:00.000Z");
    const fetch = twilioOk();
    const held = await handleStaffAlert(request(alertBody, TOKEN), deps);
    expect(await held.json()).toMatchObject({ status: "held", deliver_at: "2026-01-16T15:00:00.000Z" });
    clock.now = new Date("2026-01-16T14:59:00.000Z");
    const early = await deliverHeldStaffAlerts(deps);
    expect(await early.json()).toEqual({ status: "ok", delivered: 0, failed: 0 });
    expect(fetch).not.toHaveBeenCalled();
    clock.now = new Date("2026-01-16T15:00:00.000Z");
    const [first, second] = await Promise.all([deliverHeldStaffAlerts(deps), deliverHeldStaffAlerts(deps)]);
    const bodies = [await first.json(), await second.json()];
    expect(bodies.reduce((sum, body) => sum + body.delivered, 0)).toBe(1);
    expect(bodies.reduce((sum, body) => sum + body.failed, 0)).toBe(0);
    const third = await deliverHeldStaffAlerts(deps);
    expect(await third.json()).toEqual({ status: "ok", delivered: 0, failed: 0 });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(store.rows.filter((row) => row.status === "sent")).toHaveLength(1);
    const sentCall = fetch.mock.calls[0];
    expect(new URLSearchParams(sentCall?.[1].body).get("Body")).toBe(TEXT);
  });

  it("skips a held alert while its claim lease is live and retries after the lease expires", async () => {
    const { deps, store, clock } = harness("2026-01-16T04:00:00.000Z");
    const fetch = twilioOk();
    await handleStaffAlert(request(alertBody, TOKEN), deps);
    clock.now = new Date("2026-01-16T15:00:00.000Z");
    const held = store.rows[0];
    expect(held?.status).toBe("held");
    if (!held) return;
    held.claim_token = randomUUID();
    held.claimed_at = clock.now.toISOString();
    held.lease_until = new Date(clock.now.getTime() + STAFF_ALERT_CLAIM_LEASE_MS).toISOString();
    const live = await deliverHeldStaffAlerts(deps);
    expect(await live.json()).toEqual({ status: "ok", delivered: 0, failed: 0 });
    expect(fetch).not.toHaveBeenCalled();
    clock.now = new Date(Date.parse(held.lease_until) + 1000);
    const expired = await deliverHeldStaffAlerts(deps);
    expect(await expired.json()).toEqual({ status: "ok", delivered: 1, failed: 0 });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(held.status).toBe("sent");
    const again = await deliverHeldStaffAlerts(deps);
    expect(await again.json()).toEqual({ status: "ok", delivered: 0, failed: 0 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("guards the cron route with CRON_SECRET and schedules both Pacific offsets", async () => {
    const missing = await GET(new NextRequest("https://www.805shutters.com/api/cron/staff-alerts/"));
    expect(missing.status).toBe(503);
    vi.stubEnv("CRON_SECRET", "cron-secret");
    const rejected = await GET(new NextRequest("https://www.805shutters.com/api/cron/staff-alerts/", {
      headers: { authorization: "Bearer wrong" },
    }));
    expect(rejected.status).toBe(401);
    const authorized = await GET(new NextRequest("https://www.805shutters.com/api/cron/staff-alerts/", {
      headers: { authorization: "Bearer cron-secret" },
    }));
    expect(authorized.status).toBe(503);
    expect(await authorized.json()).toEqual({ error: "Staff alert log is unavailable." });
    const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: Array<{ path: string; schedule: string }> };
    expect(config.crons.find((entry) => entry.path.includes("staff-alerts"))).toEqual({
      path: "/api/cron/staff-alerts/",
      schedule: "0 14,15 * * *",
    });
  });
});

describe("customer email staff alerts", () => {
  const emailBody = {
    ...alertBody,
    event_type: "customer_email",
    email_message_id: "<customer-1@mail.example>",
    email_thread_id: "thread-1",
    from_address: "Ada.Lovelace@Example.com",
    summary: "The shutter color looks wrong.",
    email_subject: "Shutter color",
  };
  const emailText = "805 CUSTOMER EMAIL | Ada Lovelace | 805-100 | They need a response. The shutter color looks wrong. Reply to this text to answer them. Code: K7Q2";

  it("texts Mike and Jessica without the customer address and stores the reply fields", async () => {
    const { deps, store } = harness();
    deps.replyCode = () => "K7Q2";
    const fetch = twilioOk();
    const response = await handleStaffAlert(request(emailBody, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "sent" });
    expect(store.rows[0]).toMatchObject({
      event_type: "customer_email",
      from_address: "ada.lovelace@example.com",
      email_message_id: "<customer-1@mail.example>",
      email_thread_id: "thread-1",
      summary: "The shutter color looks wrong.",
      reply_code: "K7Q2",
      email_subject: "Shutter color",
      recipient_phones: [MIKE, JESSICA],
    });
    for (const call of fetch.mock.calls) {
      const sms = new URLSearchParams(call[1].body).get("Body") || "";
      expect(sms).toBe(emailText);
      expect(sms.toLowerCase()).not.toContain("ada.lovelace@example.com");
      expect(sms).not.toContain("@");
    }
  });

  it("keeps the address out of the text when the summary or customer name contains it", async () => {
    const { deps, store } = harness();
    deps.replyCode = () => "K7Q2";
    const fetch = twilioOk();
    const response = await handleStaffAlert(request({
      ...emailBody,
      customer: "Ada.Lovelace@Example.com",
      summary: "Please write Ada.Lovelace@Example.com about the color.",
    }, TOKEN), deps);
    expect(response.status).toBe(200);
    const sms = new URLSearchParams(fetch.mock.calls[0]?.[1].body).get("Body") || "";
    expect(sms.toLowerCase()).not.toContain("ada.lovelace@example.com");
    expect(sms).toContain("Code: K7Q2");
    expect(sms).toContain("Please write");
    expect(store.rows[0]?.from_address).toBe("ada.lovelace@example.com");
    expect(store.rows[0]?.summary?.toLowerCase()).not.toContain("ada.lovelace@example.com");
  });

  it("truncates a summary to 600 code points without splitting an emoji", async () => {
    const { deps, store } = harness();
    deps.replyCode = () => "K7Q2";
    const fetch = twilioOk();
    const emoji = "😀";
    const summary = `${"a".repeat(599)}${emoji}Z`;
    const response = await handleStaffAlert(request({ ...emailBody, summary }, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(Array.from(store.rows[0]?.summary || "")).toHaveLength(600);
    expect(store.rows[0]?.summary?.endsWith(emoji)).toBe(true);
    expect(store.rows[0]?.summary).not.toContain("Z");
    const sms = new URLSearchParams(fetch.mock.calls[0]?.[1].body).get("Body") || "";
    expect(sms).toContain(emoji);
    expect(sms).not.toContain(`${emoji}Z`);
    expect(sms.toLowerCase()).not.toContain("ada.lovelace@example.com");
  });

  it("holds a customer email during quiet hours and sends the same reply code at 7:00 AM", async () => {
    const { deps, store, clock } = harness("2026-01-16T04:00:00.000Z");
    deps.replyCode = () => "K7Q2";
    const fetch = twilioOk();
    const held = await handleStaffAlert(request(emailBody, TOKEN), deps);
    expect(await held.json()).toMatchObject({ status: "held", deliver_at: "2026-01-16T15:00:00.000Z" });
    expect(store.rows[0]?.reply_code).toBe("K7Q2");
    expect(fetch).not.toHaveBeenCalled();
    clock.now = new Date("2026-01-16T15:00:00.000Z");
    const delivered = await deliverHeldStaffAlerts(deps);
    expect(await delivered.json()).toEqual({ status: "ok", delivered: 1, failed: 0 });
    const sms = new URLSearchParams(fetch.mock.calls[0]?.[1].body).get("Body") || "";
    expect(sms).toBe(emailText);
    expect(sms.toLowerCase()).not.toContain("ada.lovelace@example.com");
    expect(store.rows[0]?.recipient_phones).toEqual([MIKE, JESSICA]);
  });

  it("dedupes the same customer email and still sends a different message", async () => {
    const { deps, store } = harness();
    deps.replyCode = () => "K7Q2";
    const fetch = twilioOk();
    const first = await handleStaffAlert(request(emailBody, TOKEN), deps);
    expect(first.status).toBe(200);
    const duplicate = await handleStaffAlert(request({ ...emailBody, summary: "A second wording of the same email." }, TOKEN), deps);
    expect(await duplicate.json()).toMatchObject({ status: "deduped" });
    const other = await handleStaffAlert(request({ ...emailBody, email_message_id: "<customer-2@mail.example>" }, TOKEN), deps);
    expect(await other.json()).toMatchObject({ status: "sent" });
    expect(store.rows.map((row) => row.status)).toEqual(["sent", "deduped", "sent"]);
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("requires the customer email fields", async () => {
    const { deps, store } = harness();
    const missingId = await handleStaffAlert(request({ ...emailBody, email_message_id: " " }, TOKEN), deps);
    expect(await missingId.json()).toEqual({ error: "email_message_id is required." });
    const badAddress = await handleStaffAlert(request({ ...emailBody, from_address: "not-an-email" }, TOKEN), deps);
    expect(await badAddress.json()).toEqual({ error: "from_address must be an email address." });
    const missingSummary = await handleStaffAlert(request({ ...emailBody, summary: "   " }, TOKEN), deps);
    expect(await missingSummary.json()).toEqual({ error: "summary is required." });
    expect(store.rows).toEqual([]);
  });
});

describe("specialist empty staff alerts", () => {
  const goLiveBody = {
    customer: "TEST",
    job_number: "805-TEST",
    missing: ["go-live test"],
    from_bot: "codex-verify",
    event_type: "specialist empty",
  };
  const goLiveText = "805 ALERT | TEST | 805-TEST | missing: go-live test | from codex-verify";

  it.each(["specialist_empty", "specialist empty", "specialist no result", "Specialist-No-Result"])(
    "accepts %s and texts Mike and Jessica on the 805 line",
    async (eventType) => {
      const { deps, store } = harness();
      const fetch = twilioOk();
      const response = await handleStaffAlert(request({ ...goLiveBody, event_type: eventType }, TOKEN), deps);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status: "sent", sids: ["SM1", "SM2"] });
      expect(store.rows[0]).toMatchObject({
        status: "sent",
        event_type: eventType,
        customer: "TEST",
        job_number: "805-TEST",
        reply_code: null,
        from_address: null,
        recipient_phones: [MIKE, JESSICA],
      });
      expect(fetch).toHaveBeenCalledTimes(2);
      const calls = fetch.mock.calls.map((call) => ({
        url: String(call[0]),
        form: new URLSearchParams(call[1].body),
      }));
      expect(calls.map((call) => call.form.get("To"))).toEqual([MIKE, JESSICA]);
      for (const call of calls) {
        expect(call.form.get("Body")).toBe(goLiveText);
        expect(call.form.get("Body")).not.toContain("Reply to this text");
        expect(call.form.get("From")).toBe(FROM);
        expect(call.form.get("From")).not.toBe(OWNER_ALERT_FROM_PHONE);
        expect(call.url).toContain(`/Accounts/${ACCOUNT}/`);
        expect(call.url).not.toContain(SHARED_ACCOUNT);
      }
    },
  );

  it("keeps a non-sale event type and still rejects a sale token", async () => {
    const { deps, store } = harness();
    const fetch = twilioOk();
    const allowed = await handleStaffAlert(request({ ...alertBody, event_type: "color_gap" }, TOKEN), deps);
    expect(allowed.status).toBe(200);
    const rejected = await handleStaffAlert(request({ ...goLiveBody, event_type: "specialist sold" }, TOKEN), deps);
    expect(rejected.status).toBe(422);
    expect(await rejected.json()).toMatchObject({ status: "rejected", error: "Sale and contract-signing events are not texted." });
    expect(store.rows.map((row) => row.status)).toEqual(["sent", "rejected"]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("includes the specialist, request, and optional reason for staff only", async () => {
    const { deps, store } = harness();
    const fetch = twilioOk();
    const response = await handleStaffAlert(request({
      event_type: "specialist_empty",
      from_bot: "quote-bot",
      specialist: "Quoter",
      customer: "Ada Lovelace",
      job_number: "805-100",
      missing: ["empty result"],
      summary: "Plantation shutters for the living room",
      reason: "No matching products",
    }, TOKEN), deps);
    expect(response.status).toBe(200);
    const text = "805 ALERT | Ada Lovelace | 805-100 | missing: empty result | specialist: Quoter | Plantation shutters for the living room | reason: No matching products | from quote-bot";
    expect(new URLSearchParams(fetch.mock.calls[0]?.[1].body).get("Body")).toBe(text);
    expect(store.rows[0]).toMatchObject({
      summary: "specialist: Quoter | Plantation shutters for the living room | reason: No matching products",
      reply_code: null,
      recipient_phones: [MIKE, JESSICA],
    });
    expect(text).not.toContain("Reply to this text");
  });

  it("accepts one customer or quote reference", async () => {
    const { deps, store } = harness();
    const fetch = twilioOk();
    const response = await handleStaffAlert(request({
      event_type: "specialist_empty",
      from_bot: "quote-bot",
      specialist: "Fetch",
      reference: "805-A2K",
      missing: ["empty result"],
      request: "Where is my quote?",
    }, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(store.rows[0]).toMatchObject({
      customer: "805-A2K",
      job_number: "805-A2K",
      summary: "specialist: Fetch | Where is my quote?",
      reply_code: null,
    });
    expect(new URLSearchParams(fetch.mock.calls[0]?.[1].body).get("Body")).toBe(
      "805 ALERT | 805-A2K | 805-A2K | missing: empty result | specialist: Fetch | Where is my quote? | from quote-bot",
    );
    const byQuote = await handleStaffAlert(request({
      event_type: "specialist no result",
      from_bot: "quote-bot",
      customer: "Ada Lovelace",
      quote: "805-0172",
      missing: ["empty result"],
    }, TOKEN), deps);
    expect(byQuote.status).toBe(200);
    expect(store.rows[1]).toMatchObject({ customer: "Ada Lovelace", job_number: "805-0172", summary: null });
    expect(fetch.mock.calls.map((call) => new URLSearchParams(call[1].body).get("To"))).toEqual([MIKE, JESSICA, MIKE, JESSICA]);
  });

  it("dedupes specialist_empty and specialist empty for the same customer, job, and missing list", async () => {
    const { deps, store } = harness();
    const fetch = twilioOk();
    const first = await handleStaffAlert(request({ ...goLiveBody, event_type: "specialist_empty" }, TOKEN), deps);
    expect(first.status).toBe(200);
    const duplicate = await handleStaffAlert(request(goLiveBody, TOKEN), deps);
    expect(await duplicate.json()).toMatchObject({ status: "deduped" });
    expect(store.rows.map((row) => row.status)).toEqual(["sent", "deduped"]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("holds the same staff text until 7:00 AM Pacific", async () => {
    const { deps, store, clock } = harness("2026-01-16T04:00:00.000Z");
    const fetch = twilioOk();
    const held = await handleStaffAlert(request({
      ...goLiveBody,
      specialist: "CFO",
      summary: "Deposit question",
    }, TOKEN), deps);
    expect(await held.json()).toMatchObject({ status: "held", deliver_at: "2026-01-16T15:00:00.000Z" });
    expect(fetch).not.toHaveBeenCalled();
    clock.now = new Date("2026-01-16T15:00:00.000Z");
    const delivered = await deliverHeldStaffAlerts(deps);
    expect(await delivered.json()).toEqual({ status: "ok", delivered: 1, failed: 0 });
    const text = "805 ALERT | TEST | 805-TEST | missing: go-live test | specialist: CFO | Deposit question | from codex-verify";
    expect(new URLSearchParams(fetch.mock.calls[0]?.[1].body).get("Body")).toBe(text);
    expect(new URLSearchParams(fetch.mock.calls[1]?.[1].body).get("To")).toBe(JESSICA);
    expect(store.rows[0]?.recipient_phones).toEqual([MIKE, JESSICA]);
  });

  it("returns validation errors for a bad specialist empty body", async () => {
    const { deps, store } = harness();
    const cases: Array<[unknown, string]> = [
      [{ event_type: "specialist_empty", from_bot: "quote-bot", missing: ["empty result"] }, "A customer or quote reference is required."],
      [{ ...goLiveBody, missing: "  " }, "missing must be a string or an array of strings."],
      [{ ...goLiveBody, specialist: 4 }, "specialist must be text."],
      [{ ...goLiveBody, reason: { why: "none" } }, "reason must be text."],
      [{ ...goLiveBody, summary: "s".repeat(601) }, "summary is too long."],
      [{ ...goLiveBody, summary: "Plantation shutters", request: "A different request" }, "summary and request disagree."],
      [{ ...goLiveBody, specialist: "Q".repeat(81) }, "specialist is too long."],
    ];
    for (const [body, error] of cases) {
      const response = await handleStaffAlert(request(body, TOKEN), deps);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error });
    }
    expect(store.rows).toEqual([]);
  });
});

describe("staff alert migration", () => {
  it("adds crm_staff_alerts after every older migration and does not alter other tables", () => {
    const names = readdirSync("supabase/migrations").filter((name) => name.endsWith(".sql")).sort();
    const file = "20261128223000_crm_staff_alerts.sql";
    const customerEmail = "20261129000100_crm_staff_alert_customer_email.sql";
    const concierge = "20261129003000_crm_concierge_appointment_webhook.sql";
    const emailIntake = "20261129010000_crm_email_intake.sql";
    const emailIntakePayments = "20261129020000_email_intake_invoice_payment.sql";
    const writers = "20261129140000_bot_single_writer_roles.sql";
    const locked = "20261129150000_lock_security_definer_functions.sql";
    const grants = "20261129160000_bot_role_function_grants.sql";
    const escalations = "20261129180000_crm_staff_escalations.sql";
    const policy = "20261129203000_crm_staff_text_policy.sql";
    const poFormat = "20261129223000_po_and_side_mark_format.sql";
    const ownerPayments = "20261130145948_owner_payment_alerts.sql";
    const paymentVoid = "20261202120000_email_intake_payment_void.sql";
    expect(names.includes(file)).toBe(true);
    expect(names.includes(customerEmail)).toBe(true);
    expect(names.includes(concierge)).toBe(true);
    expect(names.includes(emailIntake)).toBe(true);
    expect(names.includes(emailIntakePayments)).toBe(true);
    expect(names.includes(writers)).toBe(true);
    expect(names.includes(locked)).toBe(true);
    expect(names.includes(grants)).toBe(true);
    expect(names.includes(escalations)).toBe(true);
    expect(names.includes(policy)).toBe(true);
    expect(names.includes(poFormat)).toBe(true);
    expect(names.includes(ownerPayments)).toBe(true);
    expect(names.includes(paymentVoid)).toBe(true);
    // This assertion covers the migration history known when this feature shipped.
    // Later additive migrations must not require updating every historical test.
    for (const name of names.filter(name => name <= paymentVoid)) {
      if (![file, customerEmail, concierge, emailIntake, emailIntakePayments, writers, locked, grants, escalations, policy, poFormat, ownerPayments, paymentVoid].includes(name)) {
        expect(file > name).toBe(true);
      }
    }
    expect(customerEmail > file).toBe(true);
    expect(concierge > customerEmail).toBe(true);
    expect(emailIntake > concierge).toBe(true);
    expect(emailIntakePayments > emailIntake).toBe(true);
    expect(writers > emailIntakePayments).toBe(true);
    expect(locked > writers).toBe(true);
    expect(grants > locked).toBe(true);
    expect(escalations > grants).toBe(true);
    expect(policy > escalations).toBe(true);
    expect(poFormat > policy).toBe(true);
    expect(ownerPayments > poFormat).toBe(true);
    expect(paymentVoid > ownerPayments).toBe(true);
    expect(names).toContain(paymentVoid);
    expect(readFileSync(`supabase/migrations/${emailIntake}`, "utf8").toLowerCase()).not.toContain("crm_staff_alerts");
    const added = readFileSync(`supabase/migrations/${customerEmail}`, "utf8").toLowerCase();
    expect(added).toContain("add column email_message_id");
    expect(added).toContain("add column from_address");
    expect(added).toContain("create table public.crm_staff_alert_replies");
    expect(added).not.toMatch(/\bdrop\b/);
    expect(added).not.toContain("alter table public.crm_quotes");
    expect(added).not.toContain("alter table public.crm_jobs");
    expect(added).not.toContain("references public.");
    const sql = readFileSync(`supabase/migrations/${file}`, "utf8").toLowerCase();
    expect(sql).toContain("create table public.crm_staff_alerts");
    expect(sql).not.toMatch(/event_type in\s*\(/);
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("force row level security");
    expect(sql).toContain("grant select, insert, update, delete on public.crm_staff_alerts to service_role");
    expect(sql).toContain("revoke all on public.crm_staff_alerts from public, anon, authenticated, service_role");
    expect(sql).toContain("claim_due_crm_staff_alerts");
    expect(sql).not.toMatch(/\bdrop\b/);
    expect(sql).not.toContain("alter table public.crm_quotes");
    expect(sql).not.toContain("alter table public.crm_jobs");
    expect(sql).not.toContain("references public.");
    const source = readFileSync("src/lib/crm/staff-alert.ts", "utf8");
    expect(source).not.toMatch(/process\.env\.TWILIO_(ACCOUNT_SID|AUTH_TOKEN|FROM_PHONE|MESSAGING_SERVICE_SID)\b/);
    expect(source).not.toContain("sendSms");
    expect(source).not.toContain("sold-quote");
  });
});

const escalationBody = {
  customer: "Ada Lovelace", job_number: "805-100", from_bot: "codex-test",
  job_id: "00000000-0000-4000-8000-000000000001",
  quote_id: "00000000-0000-4000-8000-000000000002", open_hours: 24,
};

describe.each(["quote_not_sent_24h", "order_not_entered_24h"])("%s staff reminders", (kind) => {
  it("accepts kind and sends only the bounded reminder to Mike and Jessica", async () => {
    const { deps, store } = harness();
    const fetch = twilioOk();
    const response = await handleStaffAlert(request({ ...escalationBody, kind }, TOKEN), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "sent" });
    expect(store.rows).toHaveLength(1);
    expect(store.rows[0]).toMatchObject({ job_id: escalationBody.job_id, quote_id: escalationBody.quote_id, event_type: kind });
    expect(fetch).toHaveBeenCalledTimes(2);
    const forms = fetch.mock.calls.map((call) => new URLSearchParams(call[1].body));
    expect(forms.map((form) => form.get("To"))).toEqual([MIKE, JESSICA]);
    const reason = kind === "quote_not_sent_24h" ? "quote not sent" : "order not entered";
    expect(forms[0].get("Body")).toBe(`805 REMINDER | Ada Lovelace | 805-100 | ${reason}, 24h open\nhttps://www.805shutters.com/crm/quote/${escalationBody.quote_id}`);
  });

  it.each([
    ["2026-01-16T04:00:00Z", "2026-01-16T15:00:00.000Z"],
    ["2026-03-08T04:00:00Z", "2026-03-08T14:00:00.000Z"],
    ["2026-11-01T03:00:00Z", "2026-11-01T15:00:00.000Z"],
  ])("holds at %s and the 7 AM worker delivers exactly once", async (at, due) => {
    const { deps, clock, store } = harness(at);
    const fetch = twilioOk();
    const held = await handleStaffAlert(request({ ...escalationBody, kind }, TOKEN), deps);
    expect(await held.json()).toMatchObject({ status: "held", deliver_at: due });
    clock.now = new Date(Date.parse(due) - 1000);
    await deliverHeldStaffAlerts(deps);
    expect(fetch).not.toHaveBeenCalled();
    clock.now = new Date(due);
    await Promise.all([deliverHeldStaffAlerts(deps), deliverHeldStaffAlerts(deps)]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(store.rows[0].status).toBe("sent");
    expect(new URLSearchParams(fetch.mock.calls[0][1].body).get("Body")).toContain("805 REMINDER |");
  });

  it("stays deduped after 23 hours because a sent reminder is permanent", async () => {
    const { deps, clock } = harness();
    const fetch = twilioOk();
    await handleStaffAlert(request({ ...escalationBody, kind }, TOKEN), deps);
    clock.now = new Date(clock.now.getTime() + 23 * 3600000 - 1);
    const duplicate = await handleStaffAlert(request({ ...escalationBody, kind, customer: "Changed", open_hours: 47,
      quote_id: "00000000-0000-4000-8000-000000000003" }, TOKEN), deps);
    expect(await duplicate.json()).toMatchObject({ status: "deduped" });
    expect(fetch).toHaveBeenCalledTimes(2);
    clock.now = new Date(clock.now.getTime() + 48 * 3600000);
    const again = await handleStaffAlert(request({ ...escalationBody, kind }, TOKEN), deps);
    expect(await again.json()).toMatchObject({ status: "deduped" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("never texts an overdue held row during quiet hours", async () => {
    const { deps, clock } = harness("2026-01-16T04:00:00Z");
    const fetch = twilioOk();
    await handleStaffAlert(request({ ...escalationBody, kind }, TOKEN), deps);
    clock.now = new Date("2026-01-17T04:00:00Z");
    await deliverHeldStaffAlerts(deps);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not expose contact/payment data and stays within two GSM segments", async () => {
    const { deps } = harness();
    const fetch = twilioOk();
    await handleStaffAlert(request({ ...escalationBody, kind, customer: "É".repeat(200) + " $10,000 +1(805)555-1234 4111111111111111",
      missing: ["card 4111111111111111"], price: 10000, phone: "+18055551234" }, TOKEN), deps);
    const body = new URLSearchParams(fetch.mock.calls[0][1].body).get("Body")!;
    expect(body).not.toMatch(/10,000|555.1234|4111111111111111|card|[$É]/);
    expect(body.length + (body.match(/\|/g)?.length || 0)).toBeLessThanOrEqual(306);
    expect(body).toMatch(/^[\x00-\x7f]+$/);
  });

  it("rejects missing IDs, invalid hours, and an injected link", async () => {
    const { deps } = harness();
    const fetch = twilioOk();
    for (const patch of [{ job_id: null }, { quote_id: "https://evil.test" }, { open_hours: 23 }, { open_hours: 24.5 }]) {
      const result = await handleStaffAlert(request({ ...escalationBody, kind, ...patch }, TOKEN), deps);
      expect(result.status).toBe(400);
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});

it("drains a morning backlog larger than one claim batch", async () => {
  const { deps, clock, store } = harness("2026-01-16T04:00:00Z");
  const fetch = twilioOk();
  for (let n = 0; n < 26; n += 1) {
    await handleStaffAlert(request({ ...alertBody, job_number: `805-${n}` }, TOKEN), deps);
  }
  clock.now = new Date("2026-01-16T15:00:00Z");
  const response = await deliverHeldStaffAlerts(deps);
  expect(await response.json()).toMatchObject({ delivered: 26, failed: 0 });
  expect(store.rows.every((row) => row.status === "sent")).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(52);
});

it("does not text or mark a send when the kill switch is off", async () => {
  const { deps, env, store } = harness();
  env.STAFF_TEXT_ALERTS_ENABLED = "";
  const fetch = twilioOk();
  const response = await handleStaffAlert(request(alertBody, TOKEN), deps);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "paused" });
  expect(fetch).not.toHaveBeenCalled();
  expect(store.rows).toEqual([]);
});

it("skips PAUSED staff numbers without an error and without marking anything sent", async () => {
  const { deps, env, store } = harness();
  env.MIKE_805_SALES_SMS_NUMBER = "PAUSED";
  env.JESSICA_805_SALES_SMS_NUMBER = "PAUSED";
  const fetch = twilioOk();
  const response = await handleStaffAlert(request({ ...escalationBody, event_type: "quote_not_sent_24h", kind: "quote_not_sent_24h" }, TOKEN), deps);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "disabled" });
  expect(fetch).not.toHaveBeenCalled();
  expect(store.rows.some((row) => row.status === "sent")).toBe(false);
  expect(store.rows).toEqual([]);
});

it("keeps both held and immediate managed reminders off the owner's individual route", async () => {
  const { OWNER_PHONE } = await import("@/lib/notify/owner-alert-routing");
  const { deps, clock } = harness("2026-01-16T04:00:00Z");
  deps.env.MIKE_805_SALES_SMS_NUMBER = OWNER_PHONE;
  const fetch = twilioOk();
  await handleStaffAlert(request({ ...escalationBody, kind: "quote_not_sent_24h" }, TOKEN), deps);
  deps.env.OWNER_RECEIPTS_ENABLED = "true";
  clock.now = new Date("2026-01-16T16:00:00Z");
  await deliverHeldStaffAlerts(deps);
  await handleStaffAlert(request({ ...escalationBody, kind: "order_not_entered_24h" }, TOKEN), deps);
  expect(fetch.mock.calls.map(call => new URLSearchParams(call[1].body).get("To"))).toEqual([JESSICA, JESSICA]);
  await send805TwilioSms({ to: OWNER_PHONE, env: deps.env, body: "", mediaUrls: ["https://example.test/media"] });
  const form = new URLSearchParams(fetch.mock.calls[2][1].body);
  expect(form.has("Body")).toBe(false);
  expect(form.get("MediaUrl")).toBe("https://example.test/media");
  expect(form.get("From")).toBe(FROM);
});
