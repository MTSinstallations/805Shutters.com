# 805 CRM booking notifications

## Release configuration

Use only the 805 database (`evuxqsaucmvgyuvjpqlo`) and the 805 Vercel project. Coordinate the migration and server release. The new server needs the schema, and direct inserts start enqueueing immediately upon migration.

1. Set a distinct random `BOOKING_NOTIFY_SECRET` per environment in both server environment variables and Supabase Vault. Also set `BOOKING_NOTIFY_ORIGIN` in both places to the canonical HTTPS origin without a trailing slash. Production uses `https://www.805shutters.com`. Use a separate reachable staging origin and staging credentials for tests.
2. Check the existing server variables `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_MESSAGING_SERVICE_SID` or `TWILIO_FROM_PHONE`. Preserve the Mike sender override. Staff numbers use `JESSICA_805_APPOINTMENT_SMS_NUMBER` and `MIKE_805_APPOINTMENT_SMS_NUMBER`, falling back to `JESSICA_805_SALES_SMS_NUMBER` and `MIKE_805_SALES_SMS_NUMBER` only when the respective override is unset. Empty overrides disable recipients.
3. Customer confirmation follows `BOOKING_DELIVERY_ENABLED`. An unset value enables it in Vercel production only. Staff routing is independent. Keep real Twilio credentials out of test environments.
4. Apply `supabase/migrations/20261212220334_booking_notifications.sql` once. It uses pgcrypto, pg_net and Vault. Existing rows start skipped. Release the matching server code and verify that both POST routes are reachable without redirects or browser authentication. No Twilio console callback change is needed.

## Insert contract

For a future scheduled sales consultation set `send_customer_confirmation = true` explicitly and link the correct `job_id` or supply `meta.appointmentCustomer.phone`. Standalone events can also use `meta.customer_phone`. Customer confirmation defaults off. Staff alerts default on, with Jessica plus Mike for Jessica appointments and only Mike for Mike appointments. Set `notify_staff = false` to suppress staff alerts. Leave `notifications_status` at its default.

The CRM save RPC reserves UI notifications during insertion. The new trigger ignores those rows and existing website, voice, technical-measure and legacy mirror flows. A UI save with confirmation off records `skipped` while retaining independent staff results. The event status records submission. Consult `booking_message_log` for individual delivery outcomes.

## Authentication and recovery

The trigger sends only `{ "event_id": "<uuid>" }` to `/api/internal/booking-notify`. Its `X-Booking-Notify-Signature` header is the lowercase hex HMAC-SHA256 of the canonical UUID using `BOOKING_NOTIFY_SECRET`. This keeps the reusable secret out of the pg_net queue. A repeated valid request can only claim a pending event. Each outbound text reserves its log row before contacting Twilio. Signed `/api/twilio/status?log=<uuid>` callbacks bind the reservation to a message SID, including when a callback wins the race with the send response.

If the webhook fails before claim, the event may remain pending. Inspect pg_net response codes and the endpoint configuration. Replay only the same signed request for a still-pending event. For a stuck sending event, an ambiguous provider response or partial failure, reconcile the log with Twilio first. Do not reset the event or delete reservations to force another send.

```sql
select e.id, e.notifications_status, e.notifications_sent_at, e.notifications_error,
       l.kind, l.to_number, l.twilio_sid, l.status, l.error_code, l.updated_at
from public.crm_calendar_events e
left join public.booking_message_log l on l.event_id = e.id
where e.id = $1
order by l.created_at;
```

## Local staging evidence, December 12, 2026

Isolated Supabase PostgreSQL 17.6 with the 805 booking schema, Vault, pg_net over TLS and PostgREST. The CRM calendar POST used a test staff session. Twilio HTTP requests were intercepted. Message IDs and signed delivery callbacks were simulated. No SMS left staging. The direct request ran three times concurrently. Each route produced matching bodies, media, destinations and sender choices. A delivered callback arrived before the send response, followed by a stale sent callback.

| Source | Kind | Test destination | Simulated SID suffix | Log status |
| --- | --- | --- | --- | --- |
| Direct | customer | +18055550101 | 3a8a2cfa | delivered |
| Direct | staff | +18055550102 | 771cbec6 | delivered |
| Direct | staff | +18055550103 | 2c8f9b8a | delivered |
| CRM | customer | +18055550101 | 1c2d9411 | delivered |
| CRM | staff | +18055550102 | 2185d276 | delivered |
| CRM | staff | +18055550103 | ed651e13 | delivered |

The unchecked CRM test logged one customer skip and two staff submissions. A historical test event logged two skips and zero submissions. Run the portable regression tests with `npm test -- booking-notifications src/lib/crm/backend.test.ts`.
