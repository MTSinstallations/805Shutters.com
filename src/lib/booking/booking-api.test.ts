import {
  beforeAll,
  beforeEach,
  afterAll,
  describe,
  it,
  expect,
  vi,
} from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { bookingDatabaseFixture } from "./database-fixture";
const state = vi.hoisted(() => ({ client: null as unknown, after: vi.fn() }));
vi.mock("@/lib/supabase-server", () => ({
  getSupabaseServiceClient: () => state.client,
}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: state.after,
}));
vi.mock("@/lib/crm/auth", async (original) => ({
  ...(await original<typeof import("@/lib/crm/auth")>()),
  requireCrmUser: async () => ({
    supabase: state.client,
    email: "test@local.invalid",
  }),
}));
vi.mock("@/lib/booking/geo", async (original) => ({
  ...(await original<typeof import("./geo")>()),
  geocodeBookingAddress: async (address: string) => ({
    configured: true,
    point: address ? { lat: 34, lng: -119 } : null,
    formattedAddress: address,
  }),
}));
vi.mock("@/lib/booking/travel", async (original) => ({
  ...(await original<typeof import("./travel")>()),
  googleDriveEstimator: () => async () => 15 * 60,
}));
import { POST as requestPOST } from "@/app/api/booking/time-request/route";
import { POST } from "@/app/api/booking/route";
import { POST as staffOverridePOST } from "@/app/api/crm/booking/override/route";
import { GET as publicGET } from "@/app/api/booking/availability/route";
import { GET as staffGET } from "@/app/api/crm/availability/route";
const db = new PGlite();
const client = {
  async rpc(name: string, args: Record<string, unknown>) {
    try {
      if (!/^booking_[a-z_]+$/.test(name)) throw new Error("Unexpected RPC");
      const keys = Object.keys(args);
      const result = await db.query<{ result: unknown }>(
        `select public.${name}(${keys.map((key, i) => `${key}=>$${i + 1}`).join(",")}) result`,
        keys.map((k) =>
          typeof args[k] === "object" ? JSON.stringify(args[k]) : args[k],
        ),
      );
      return { data: result.rows[0].result, error: null };
    } catch (error) {
      return { data: null, error: { message: (error as Error).message } };
    }
  },
  from(name: string) {
    if (name !== "booking_requests")
      throw new Error(`Unexpected direct write/read ${name}`);
    return {
      select() {
        return {
          eq(_column: string, key: string) {
            return {
              async maybeSingle() {
                const result = await db.query(
                  "select request_hash,response from booking_requests where key=$1",
                  [key],
                );
                return { data: result.rows[0] || null, error: null };
              },
            };
          },
        };
      },
    };
  },
};
beforeAll(async () => {
  await db.exec(bookingDatabaseFixture());
  state.client = client;
}, 30000);
beforeEach(async () => {
  await db.exec(
    "truncate booking_manual_travel_waivers,booking_manual_override_log,booking_outbox,booking_requests,booking_route_protections,crm_quotes,crm_calendar_events,crm_jobs,leads,sales_805_appointments,crm_availability_slots cascade;",
  );
  state.after.mockClear();
  state.client = client;
});
afterAll(() => db.close());
const base = {
  date: "2035-10-01",
  time: "10:00",
  name: "Local Test",
  phone: "8055550100",
  address: "123 Main St",
  windowCount: 5,
};
const submit = async (body: Record<string, unknown>, headers: Record<string,string> = {}) => {
  const snapshot = (
    await db.query<{ result: { revision: string } }>(
      "select booking_schedule_snapshot('2035-10') result",
    )
  ).rows[0].result;
  return POST(
    new NextRequest("http://localhost/api/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ revision: snapshot.revision, ...body }),
    }),
  );
};
const publish = () =>
  db.exec(
    "insert into crm_availability_slots(owner,start_at,end_at,status,source) values('Jessica','2035-10-01 15:00Z','2035-10-02 00:00Z','available','crm_working_ranges')",
  );
describe("shared public / CRM booking APIs", () => {
  it("fails closed without the database and still requires an address for commercial availability", async () => {
    state.client = null;
    expect(
      (
        await publicGET(
          new NextRequest(
            "http://localhost/api/booking/availability?month=2035-10&address=123%20Main&windowCount=5",
          ),
        )
      ).status,
    ).toBe(503);
    state.client = client;
    expect(
      (
        await publicGET(
          new NextRequest(
            "http://localhost/api/booking/availability?month=2035-10&windowCount=5&variant=commercial",
          ),
        )
      ).status,
    ).toBe(400);
  });
  it("returns zero available starts for an empty October", async () => {
    const response = await publicGET(
      new NextRequest(
        "http://localhost/api/booking/availability?month=2035-10&address=123%20Main&windowCount=5",
      ),
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(
      body.days
        .flatMap((d: { slots: unknown[] }) => d.slots)
        .filter((s: { available: boolean }) => s.available),
    ).toHaveLength(0);
  });
  it("matches public and staff slots, with private reasons only in the CRM preview", async () => {
    await publish();
    const q = "month=2035-10&address=123%20Main&windowCount=5";
    const publicBody = await (
      await publicGET(
        new NextRequest(`http://localhost/api/booking/availability?${q}`),
      )
    ).json();
    const staffBody = await (
      await staffGET(
        new NextRequest(
          `http://localhost/api/crm/availability?${q}&preview=true`,
        ),
      )
    ).json();
    expect(publicBody.days).toEqual(
      staffBody.days.map((d: { slots: Array<Record<string, unknown>> }) => ({
        ...d,
        slots: d.slots.map(({ reason, ...s }) => s),
      })),
    );
    expect(JSON.stringify(publicBody)).not.toContain('"reason"');
    expect(publicBody.revision).toBe(staffBody.revision);
  });
  it("saves once, queues effects after commit, and preserves the result on retry", async () => {
    await publish();
    const key = randomUUID();
    const first = await submit({ ...base, idempotencyKey: key });
    expect(first.status).toBe(200);
    const body = await first.json();
    expect(body.assignedTo).toBe("Jessica");
    expect(state.after).toHaveBeenCalledTimes(1);
    const retry = await submit({ ...base, idempotencyKey: key });
    expect(retry.status).toBe(200);
    expect((await retry.json()).calendarEventId).toBe(body.calendarEventId);
    expect(state.after).toHaveBeenCalledTimes(1);
    expect(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from booking_outbox",
        )
      ).rows[0].n,
    ).toBe(9);
  });
  it("opens a one-hour residential calendar without collecting any details", async () => {
    await publish();
    const response = await publicGET(new NextRequest("http://localhost/api/booking/availability?month=2035-10"));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.addressChecked).toBe(false);
    expect(result.appointmentDurationMinutes).toBe(60);
    expect(result.days.some((day: { available: boolean }) => day.available)).toBe(true);
    const checked = await publicGET(new NextRequest("http://localhost/api/booking/availability?month=2035-10&address=123%20Main&windowCount=31"));
    expect(await checked.json()).toMatchObject({ addressChecked: true, appointmentDurationMinutes: 60 });
  });
  it.each([undefined, null, "", 31, 500])("books a fixed hour with optional count %s across all records and outbox effects", async count => {
    await publish();
    const response = await submit({ ...base, windowCount: count, variant: "standard", idempotencyKey: randomUUID() });
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.notificationsQueued).toBe(true);
    expect(result).not.toHaveProperty("smsConfirmationSent");
    const savedCount = count || null;
    const events = await db.query<{ minutes: number; meta: Record<string, unknown> }>("select extract(epoch from (end_at-start_at))/60 as minutes,meta from crm_calendar_events");
    expect(Number(events.rows[0].minutes)).toBe(60);
    expect(events.rows[0].meta).toMatchObject({ windowCount: savedCount, bookingDurationPolicy: "residential_fixed_60_v1", appointmentDurationMinutes: 60 });
    const jobs = await db.query<{ minutes: number; meta: Record<string, unknown> }>("select extract(epoch from (appointment_end-appointment_start))/60 as minutes,meta from crm_jobs");
    expect(Number(jobs.rows[0].minutes)).toBe(60);
    expect(jobs.rows[0].meta.windowCount).toBe(savedCount);
    const leads = await db.query<{ meta: Record<string, unknown> }>("select meta from leads");
    expect(leads.rows[0].meta.windowCount).toBe(savedCount);
    const effects = await db.query<{ payload: Record<string, unknown> }>("select payload from booking_outbox where kind <> 'meta_schedule'");
    expect(effects.rows).toHaveLength(8);
    for (const { payload } of effects.rows) {
      expect(payload.windowCount).toBe(savedCount);
      expect(payload.appointmentDurationMinutes).toBe(60);
      expect(Date.parse(String(payload.endAt)) - Date.parse(String(payload.startAt))).toBe(3600000);
    }
    // after() is intercepted: no messages, webhooks, or external calendar writes occur.
    expect(state.after).toHaveBeenCalledTimes(1);
  });
  it("preserves commercial window-count duration and requires a count", async () => {
    await publish();
    expect((await submit({ ...base, variant: "commercial", windowCount: null, idempotencyKey: randomUUID() })).status).toBe(400);
    expect((await submit({ ...base, variant: "commercial", windowCount: 31, idempotencyKey: randomUUID() })).status).toBe(200);
    const events = await db.query<{ minutes: number; meta: Record<string, unknown> }>("select extract(epoch from (end_at-start_at))/60 as minutes,meta from crm_calendar_events");
    expect(Number(events.rows[0].minutes)).toBe(180);
    expect(events.rows[0].meta).not.toHaveProperty("bookingDurationPolicy");
  });
  it("never commits without the required address even when calendar openings are visible", async () => {
    await publish();
    expect((await submit({ ...base, address: "", windowCount: null, idempotencyKey: randomUUID() })).status).toBe(400);
    expect(state.after).not.toHaveBeenCalled();
  });
  it("rejects a stale time without writes or messages", async () => {
    const response = await submit({ ...base, idempotencyKey: randomUUID() });
    expect(response.status).toBe(409);
    expect(state.after).not.toHaveBeenCalled();
    expect(
      (await db.query<{ n: number }>("select count(*)::int n from leads"))
        .rows[0].n,
    ).toBe(0);
  });
  it("rejects malformed dates, durations and request keys", async () => {
    for (const changed of [
      { date: "2035-02-30" },
      { time: "10:15" },
      { windowCount: 0 },
      { windowCount: "garbage" },
      { windowCount: 1.5 },
      { variant: "unknown" },
      { idempotencyKey: "bad" },
    ])
      expect(
        (await submit({ ...base, idempotencyKey: randomUUID(), ...changed }))
          .status,
      ).toBe(400);
  });
  it("rejects an outdated revision even if the requested hour is still open", async () => {
    await publish();
    const response = await submit({
      ...base,
      idempotencyKey: randomUUID(),
      revision: "outdated",
    });
    expect(response.status).toBe(409);
    expect(state.after).not.toHaveBeenCalled();
    expect(
      (await db.query<{ n: number }>("select count(*)::int n from leads"))
        .rows[0].n,
    ).toBe(0);
  });
});

const requestTime = async (overrides: Record<string, unknown> = {}, headers = {}) => {
  const revision = (await db.query<{ revision: string }>("select revision::text from booking_schedule_state")).rows[0].revision;
  return requestPOST(new NextRequest("http://localhost/api/booking/time-request/", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ ...base, time: "18:00", windowCount: null, idempotencyKey: randomUUID(), revision, ...overrides }),
  }));
};
describe("pending consultation time requests", () => {
  it("offers 8 AM–6 PM request starts outside published hours, with conflicts gray", async () => {
    await db.exec("insert into crm_calendar_events(title,assigned_to,start_at,end_at) values('Busy','Jessica','2035-10-01 16:00Z','2035-10-01 17:00Z')");
    const response = await publicGET(new NextRequest("http://localhost/api/booking/availability?month=2035-10&mode=request"));
    const body = await response.json();
    expect(body.mode).toBe("request");
    expect(body.addressChecked).toBe(false);
    const day = body.days[0];
    expect(day.slots).toHaveLength(21);
    expect(day.slots[0]).toMatchObject({ time: "08:00", available: true });
    expect(day.slots.at(-1)).toMatchObject({ time: "18:00", available: true });
    expect(day.slots.find((s: {time:string}) => s.time === "09:00").available).toBe(false);
    expect(day.slots.find((s: {time:string}) => s.time === "08:30").available).toBe(false);
    expect(day.slots[0]).not.toHaveProperty("reason");
  });
  it("saves an unknown-count pending request atomically, with owner-only notification and no appointment", async () => {
    const key = randomUUID();
    const response = await requestTime({ idempotencyKey: key, notes: "Gate code 1234", productTypes: ["Shutters"] });
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.status).toBe("pending");
    const retry = await requestTime({ idempotencyKey: key, notes: "Gate code 1234", productTypes: ["Shutters"], revision: "obsolete" });
    expect(await retry.json()).toEqual(result);
    const job = (await db.query("select status,sales_owner,appointment_start,appointment_end,meta from crm_jobs")).rows[0];
    expect(job).toMatchObject({ status: "follow_up", sales_owner: "Mike", appointment_start: null, appointment_end: null,
      meta: { requestStatus: "pending", windowCount: null, notes: "Gate code 1234", appointmentDurationMinutes: 60 } });
    const counts = (await db.query("select (select count(*) from leads)::int leads,(select count(*) from crm_calendar_events)::int events,(select count(*) from crm_quotes)::int quotes,(select count(*) from booking_outbox)::int effects")).rows[0];
    expect(counts).toEqual({ leads: 1, events: 0, quotes: 0, effects: 1 });
    const outbox = (await db.query<{kind:string;payload:{startAt:string}}>("select kind,payload from booking_outbox")).rows[0];
    expect(outbox).toMatchObject({ kind: "owner_time_request_sms", payload: { notes: "Gate code 1234" } });
    expect(new Date((outbox.payload as { startAt:string }).startAt).toISOString()).toBe("2035-10-02T01:00:00.000Z");
    expect((await requestTime({ idempotencyKey: key, notes: "Changed" })).status).toBe(409);
  });
  it("rejects changed schedules and occupied requests without partial records", async () => {
    expect((await requestTime({ revision: "old" })).status).toBe(409);
    await db.exec("insert into crm_calendar_events(title,assigned_to,start_at,end_at) values('Busy','Jessica','2035-10-02 01:00Z','2035-10-02 02:00Z')");
    expect((await requestTime()).status).toBe(409);
    expect((await db.query<{n:number}>("select count(*)::int n from leads")).rows[0].n).toBe(0);
  });
  it("preserves normal commercial rules and rejects malformed/foreign-origin submissions", async () => {
    expect((await requestTime({ variant: "commercial" })).status).toBe(400);
    expect((await publicGET(new NextRequest("http://localhost/api/booking/availability?month=2035-10&mode=request&variant=commercial"))).status).toBe(400);
    for (const overrides of [{time:"18:30"},{time:"07:30"},{date:"2035-02-30"},{phone:"nope"},{email:"nope"},{windowCount:-1}])
      expect((await requestTime(overrides)).status).toBe(400);
    expect((await requestTime({}, { origin: "https://foreign.invalid" })).status).toBe(403);
  });
  it("fails before saving if production SMS configuration is missing", async () => {
    vi.stubEnv("BOOKING_DELIVERY_ENABLED", "true");
    vi.stubEnv("MIKE_805_SALES_SMS_NUMBER", undefined);
    try {
      expect((await requestTime()).status).toBe(503);
      expect((await db.query<{n:number}>("select count(*)::int n from leads")).rows[0].n).toBe(0);
    } finally { vi.unstubAllEnvs(); }
  });
  it("bounds repeated owner alerts while permitting replay", async () => {
    const key = randomUUID();
    expect((await requestTime({ idempotencyKey: key })).status).toBe(200);
    expect((await requestTime({ time: "17:30" })).status).toBe(200);
    expect((await requestTime({ time: "17:00" })).status).toBe(200);
    expect((await requestTime({ time: "16:30" })).status).toBe(429);
    expect((await requestTime({ idempotencyKey: key })).status).toBe(200);
  });
});

it.each(["booking", "request"])("persists the full covering list for a %s without dropping newly offered types", async mode => {
  const productTypes = ["Woven Shades", "Bamboo Shades", "Layered Shades", "Mini Blinds", "Exterior Shades", "Roman Shades"];
  await publish();
  const response = mode === "booking"
    ? await submit({ ...base, productTypes, idempotencyKey: randomUUID() })
    : await requestTime({ productTypes });
  expect(response.status).toBe(200);
  const saved = (await db.query<{ meta: { productTypes: string[] } }>("select meta from leads")).rows[0];
  expect(saved.meta.productTypes).toHaveLength(productTypes.length);
  expect(saved.meta.productTypes).toEqual(expect.arrayContaining(productTypes));
});


it.each([true, false])("stores follow-up choice %s in CRM, calendar, and notification data without duplicating retries", async followUpRequested => {
  await publish();
  const payload = { ...base, followUpRequested, idempotencyKey: randomUUID() };
  expect((await submit(payload)).status).toBe(200);
  expect((await submit(payload)).status).toBe(200);
  for (const table of ['leads', 'crm_jobs', 'crm_calendar_events']) {
    const records = (await db.query<{ meta: { followUpRequested: boolean }; notes: string }>(`select meta, notes from ${table}`)).rows;
    expect(records).toHaveLength(1);
    expect(records[0].meta.followUpRequested).toBe(followUpRequested);
    expect(records[0].notes).toContain(followUpRequested ? 'Customer requested a follow-up' : 'Customer indicated no follow-up needed.');
  }
  const effects = (await db.query<{ payload: { followUpRequested: boolean } }>("select payload from booking_outbox where kind <> 'meta_schedule'")).rows;
  expect(effects.length).toBeGreaterThan(0);
  expect(effects.every(effect => effect.payload.followUpRequested === followUpRequested)).toBe(true);
  const job = (await db.query<{ next_action: string }>('select next_action from crm_jobs')).rows[0];
  expect(job.next_action).toBe(followUpRequested ? 'Follow up with customer to confirm appointment details' : 'Review self-booking and prepare appointment');
});

it("persists ad UTMs and exposes the saved lead ID as the Schedule event ID", async () => {
  await publish();
  const utms = { utm_source: "test", utm_medium: "cpc", utm_campaign: "verify", utm_content: "roman-book-now" };
  const response = await submit({ ...base, ...utms, idempotencyKey: randomUUID() }, { "user-agent": "QA browser", "x-forwarded-for":"192.0.2.1", cookie:"_fbp=fb.1.1700000000000.123; _fbc=fb.1.1700000000000.AbC" });
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result.eventId).toBe(result.leadId);
  const lead = (await db.query("select id,utm_source,utm_medium,utm_campaign,utm_content from leads where id=$1", [result.leadId])).rows[0];
  expect(lead).toEqual({ id: result.leadId, ...utms });
  const meta = (await db.query<{payload: Record<string, unknown>}>("select payload from booking_outbox where kind='meta_schedule'")).rows;
  expect(meta).toHaveLength(1);
  expect(meta[0].payload).toMatchObject({ eventId: result.eventId, eventTime: expect.any(Number), matching: { ph: [expect.stringMatching(/^[a-f0-9]{64}$/)], client_ip_address:"192.0.2.1", client_user_agent:"QA browser", fbp:"fb.1.1700000000000.123", fbc:"fb.1.1700000000000.AbC" } });
  for (const field of ["name", "phone", "email", "address", "userAgent", "referrer", "fbp", "fbc"])
    expect(meta[0].payload).not.toHaveProperty(field);
});

it("blocks a refreshed booking with a new key for 24 hours, including formatted phone/address variants", async () => {
  await publish();
  expect((await submit({ ...base, idempotencyKey: randomUUID() })).status).toBe(200);
  const duplicate = await submit({ ...base, time: "13:00", name: "  LOCAL   TEST  ", phone: "+1 (805) 555-0100", address: "123 Main St.", idempotencyKey: randomUUID() });
  expect(duplicate.status).toBe(409);
  expect((await duplicate.json()).message).toContain("already booked");
  expect((await db.query<{n:number}>("select count(*)::int n from leads")).rows[0].n).toBe(1);
  await db.exec("update leads set created_at=now()-interval '24 hours 1 second'");
  expect((await submit({ ...base, time: "13:00", idempotencyKey: randomUUID() })).status).toBe(200);
});

it("rolls back every booking record when the CRM lead write fails", async () => {
  await publish();
  await db.exec("create function reject_test_lead() returns trigger language plpgsql as $$begin raise exception 'TEST_CRM_WRITE_FAILURE';end$$; create trigger reject_test_lead before insert on leads for each row execute function reject_test_lead();");
  try {
    expect((await submit({ ...base, idempotencyKey: randomUUID() })).status).toBe(503);
    for (const table of ["leads","crm_jobs","crm_calendar_events","booking_requests","booking_outbox"])
      expect((await db.query<{n:number}>(`select count(*)::int n from ${table}`)).rows[0].n).toBe(0);
    expect(state.after).not.toHaveBeenCalled();
  } finally { await db.exec("drop trigger reject_test_lead on leads; drop function reject_test_lead();"); }
});

it("refuses a preview booking against the production Supabase project", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://evuxqsaucmvgyuvjpqlo.supabase.co");
  try {
    const response = await submit({ ...base, idempotencyKey: randomUUID() });
    expect(response.status).toBe(503);
    expect((await response.json()).message).toContain("isolated preview database");
    expect(state.after).not.toHaveBeenCalled();
  } finally { vi.unstubAllEnvs(); }
});

it.each(["facebook", "instagram"])("queues one owner alert only after a %s booking commits, never on retry", async utm_source => {
  await publish();
  const input = { ...base, utm_source, idempotencyKey: randomUUID() };
  const first = await submit(input);
  expect(first.status).toBe(200);
  const saved = await first.json();
  expect((await submit(input)).status).toBe(200);
  const effects = await db.query<{ payload: Record<string, unknown> }>("select payload from booking_outbox where kind='meta_booking_sms'");
  expect(effects.rows).toHaveLength(1);
  expect(effects.rows[0].payload).toMatchObject({ calendarEventId: saved.calendarEventId, name: base.name,
    bookingChannel: utm_source === "instagram" ? "Instagram" : "Meta",
    metaSource: utm_source === "instagram" ? "Instagram" : "Facebook/Instagram" });
});
it("does not queue an owner alert for an unavailable Meta appointment", async () => {
  const response = await submit({ ...base, utm_source: "instagram", idempotencyKey: randomUUID() });
  expect(response.status).toBe(409);
  expect((await db.query("select * from booking_outbox")).rows).toHaveLength(0);
});
it("rejects a public forged override and lets an authenticated staff override book, log, and queue calendar sync", async () => {
  await publish();
  const forged = await submit({
    ...base,
    manual_override: true,
    override_by: "Mike Shepard",
    override_reason: "Owner ordered it",
    idempotencyKey: randomUUID(),
  });
  expect(forged.status).toBe(400);
  expect((await forged.json()).message).toContain("public booking form");
  expect((await db.query<{ n: number }>("select count(*)::int n from leads")).rows[0].n).toBe(0);

  const blank = await staffOverridePOST(new NextRequest("http://localhost/api/crm/booking/override", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...base, manual_override: true, override_by: " ", override_reason: "Owner ordered it", idempotencyKey: randomUUID() }),
  }));
  expect(blank.status).toBe(400);
  const missing = await staffOverridePOST(new NextRequest("http://localhost/api/crm/booking/override", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...base, idempotencyKey: randomUUID() }),
  }));
  expect(missing.status).toBe(403);

  expect((await submit({ ...base, idempotencyKey: randomUUID() })).status).toBe(200);
  const revision = (await db.query<{ result: { revision: string } }>("select booking_schedule_snapshot('2035-10') result")).rows[0].result.revision;
  const booked = await staffOverridePOST(new NextRequest("http://localhost/api/crm/booking/override", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...base,
      name: "Steve Geldman",
      phone: "8055550199",
      time: "11:00",
      revision,
      manual_override: true,
      override_by: "Mike Shepard",
      override_reason: "Owner ordered this consultation despite the route recheck.",
      idempotencyKey: randomUUID(),
    }),
  }));
  const body = await booked.json();
  expect(booked.status).toBe(200);
  expect(body.assignedTo).toBe("Jessica");
  expect(state.after).toHaveBeenCalled();
  const jobs = await db.query<{ customer_name: string }>("select customer_name from crm_jobs");
  expect(jobs.rows.map((row) => row.customer_name).sort()).toEqual(["Local Test", "Steve Geldman"]);
  const log = await db.query<{ event_id: string; override_by: string; override_reason: string }>("select event_id, override_by, override_reason from booking_manual_override_log");
  expect(log.rows).toEqual([{
    event_id: body.calendarEventId,
    override_by: "Mike Shepard",
    override_reason: "Owner ordered this consultation despite the route recheck.",
  }]);
  expect((await db.query<{ n: number }>("select count(*)::int n from booking_outbox where kind='google_calendar'")).rows[0].n).toBeGreaterThan(0);
  const blocked = await submit({ ...base, name: "Another Customer", phone: "8055550188", time: "12:00", idempotencyKey: randomUUID() });
  expect(blocked.status).toBe(409);
});

it("does not queue a Meta owner alert for a regular website booking", async () => {
  await publish();
  expect((await submit({ ...base, idempotencyKey: randomUUID() })).status).toBe(200);
  expect((await db.query("select * from booking_outbox where kind='meta_booking_sms'")).rows).toHaveLength(0);
});
