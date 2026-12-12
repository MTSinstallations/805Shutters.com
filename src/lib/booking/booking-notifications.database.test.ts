import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { bookingDatabaseFixture } from "./database-fixture";

const db = new PGlite({ extensions: { pgcrypto } });
const secret = randomUUID();
const event = {
  title: "Test consultation", assigned_to: "Jessica",
  start_at: "2035-09-10T17:00:00.000Z", end_at: "2035-09-10T18:00:00.000Z"
};

beforeAll(async () => {
  await db.exec(bookingDatabaseFixture());
  // Only emulate the hosted extensions. Exercise the real booking RPC,
  // pgcrypto HMAC, trigger predicates, constraints and access grants.
  await db.exec(`
    create schema extensions;
    create schema vault;
    create table vault.decrypted_secrets(name text, decrypted_secret text);
    insert into vault.decrypted_secrets values
      ('BOOKING_NOTIFY_SECRET','${secret}'),('BOOKING_NOTIFY_ORIGIN','https://stage.invalid');
    create schema net;
    create table net.requests(url text, headers jsonb, body jsonb);
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int)
      returns bigint language sql as $$
        insert into net.requests values ($1,$2,$3) returning 1::bigint;
      $$;
    insert into public.crm_calendar_events(title,start_at,end_at)
      values('Pre-migration',now()+interval '1 day',now()+interval '2 days');
  `);
  const sql = readFileSync("supabase/migrations/20261212220334_booking_notifications.sql", "utf8")
    .replace(/^create extension if not exists (pg_net|supabase_vault) .*;$/gm, "");
  await db.exec(sql);
}, 30000);
afterAll(() => db.close());

it("queues only direct pending inserts and never exposes the reusable secret", async () => {
  const { rows: [saved] } = await db.query<{ id: string }>(`insert into crm_calendar_events(title,start_at,end_at)
    values('Direct',now()+interval '1 day',now()+interval '2 days')
    returning id,send_customer_confirmation,notify_staff,notifications_status`);
  expect(saved).toMatchObject({ send_customer_confirmation: false, notify_staff: true, notifications_status: "pending" });
  for (const choice of [true, false]) {
    const { rows } = await db.query<{ event: unknown }>("select booking_admin_create($1,$2,'staff@local.invalid') as event",
      [JSON.stringify({ ...event, meta: { sendCustomerConfirmation: choice } }), randomUUID()]);
    expect(rows[0].event).toMatchObject({ notifications_status: "sending", send_customer_confirmation: choice });
  }
  await db.exec(`
    insert into crm_calendar_events(title,start_at,end_at,notifications_status,meta) values
      ('Already sent',now(),now()+interval '1 hour','sent','{}'),
      ('Voice',now(),now()+interval '1 hour','pending','{"bookingSource":"805_phone"}'),
      ('Measure',now(),now()+interval '1 hour','pending','{"source":"technical_measure"}');
    update crm_calendar_events set notes='edited' where title='Direct';
  `);
  expect((await db.query("select notifications_status from crm_calendar_events where title='Pre-migration'")).rows)
    .toEqual([{ notifications_status: "skipped" }]);
  expect((await db.query("select * from net.requests")).rows).toEqual([{
    url: "https://stage.invalid/api/internal/booking-notify",
    body: { event_id: saved.id },
    headers: { "Content-Type": "application/json",
      "X-Booking-Notify-Signature": createHmac("sha256", secret).update(String(saved.id)).digest("hex") }
  }]);
});

it("keeps logs private and forbids a second customer reservation even at a different number", async () => {
  for (const role of ["anon", "authenticated", "service_role"]) {
    const { rows } = await db.query<{ allowed: boolean }>(`select has_table_privilege('${role}','booking_message_log','select') as allowed`);
    expect(rows[0].allowed).toBe(role === "service_role");
  }
  const reserve = (to: string) => db.query(`insert into booking_message_log(event_id,kind,to_number,status)
    select id,'customer',$1,'sending' from crm_calendar_events where title='Pre-migration'`, [to]);
  await reserve("+18055550101");
  await expect(reserve("+18055550102")).rejects.toMatchObject({ code: "23505" });
});

it("persists configuration failure without rejecting a booking", async () => {
  await db.exec(`delete from vault.decrypted_secrets;
    insert into crm_calendar_events(title,start_at,end_at) values('No secret',now(),now()+interval '1 hour')`);
  expect((await db.query("select notifications_status,notifications_error from crm_calendar_events where title='No secret'")).rows)
    .toEqual([{ notifications_status: "failed", notifications_error: "webhook_not_configured" }]);
});
