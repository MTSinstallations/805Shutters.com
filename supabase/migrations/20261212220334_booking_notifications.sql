-- 805 only. Existing appointments must never become eligible for a replay.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

alter table public.crm_calendar_events
  add column send_customer_confirmation boolean not null default false,
  add column notify_staff boolean not null default true,
  add column notifications_status text not null default 'skipped'
    check (notifications_status in ('pending','sending','sent','failed','skipped')),
  add column notifications_sent_at timestamptz,
  add column notifications_error text;
alter table public.crm_calendar_events alter column notifications_status set default 'pending';

create table public.booking_message_log (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.crm_calendar_events(id) on delete cascade,
  kind text not null check (kind in ('customer','staff')),
  to_number text,
  twilio_sid text unique,
  status text not null check (status in
    ('sending','skipped','queued','sent','delivered','undelivered','failed')),
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Reserve before HTTP. Even a lost Twilio response must not enable another send.
create unique index booking_one_customer on public.booking_message_log(event_id) where kind='customer';
create unique index booking_one_staff_number on public.booking_message_log(event_id,to_number) where kind='staff';
create trigger booking_message_updated before update on public.booking_message_log
  for each row execute function public.set_updated_at();
alter table public.booking_message_log enable row level security;
revoke all on public.booking_message_log from public, anon, authenticated, service_role;
grant insert, select, update on public.booking_message_log to service_role;
create policy booking_message_service on public.booking_message_log for all to service_role
  using (true) with check (true);

-- booking_admin_create copies meta and stamps staff_manual_create itself.
-- Consume the UI choice at INSERT, before the AFTER trigger can see the row.
-- Older UI versions still own their sends during a rolling release.
create function booking_private.booking_notification_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.meta #>> '{adminScheduleOverride,reason}' = 'staff_manual_create' then
    new.send_customer_confirmation := coalesce(new.meta->'sendCustomerConfirmation' = 'true'::jsonb, false);
    new.notifications_status := case when new.meta ? 'sendCustomerConfirmation' then 'sending' else 'skipped' end;
    new.meta := new.meta - 'sendCustomerConfirmation';
  elsif new.meta->>'bookingSource' in ('website','805_phone')
     or new.meta->>'bookingAuthority' = 'jessica_v1'
     or new.meta->>'source' = 'technical_measure'
     or new.meta ? 'sales_805_appointment_id' then
    -- Existing booking_outbox delivery, technical-measure UI or legacy mirror.
    new.notifications_status := 'skipped';
  end if;
  return new;
end $$;
revoke all on function booking_private.booking_notification_owner() from public, anon, authenticated;
create trigger booking_notification_owner before insert on public.crm_calendar_events
  for each row when (new.notifications_status = 'pending')
  execute function booking_private.booking_notification_owner();

-- Only this trigger needs access to Vault. Neither request fields nor event
-- metadata can select the destination. pg_net dispatches after commit.
create function booking_private.enqueue_booking_notification() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  secret text;
  origin text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name='BOOKING_NOTIFY_SECRET';
  select decrypted_secret into origin from vault.decrypted_secrets where name='BOOKING_NOTIFY_ORIGIN';
  if nullif(btrim(secret),'') is null or origin is null or origin !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?$' then
    update public.crm_calendar_events set notifications_status='failed', notifications_error='webhook_not_configured'
      where id=new.id and notifications_status='pending';
    return null;
  end if;
  -- Some pg_net versions grant PUBLIC read access to the transient queue.
  -- Bind the header to this UUID instead of exposing a reusable Vault key.
  perform net.http_post(
    url := origin || '/api/internal/booking-notify',
    headers := jsonb_build_object('Content-Type','application/json','X-Booking-Notify-Signature',
      encode(extensions.hmac(new.id::text,secret,'sha256'),'hex')),
    body := jsonb_build_object('event_id',new.id),
    timeout_milliseconds := 45000
  );
  return null;
exception when others then
  -- Do not log the SQL statement, headers or provider error.
  update public.crm_calendar_events set notifications_status='failed', notifications_error='webhook_enqueue_failed'
    where id=new.id and notifications_status='pending';
  return null;
end $$;
revoke all on function booking_private.enqueue_booking_notification() from public, anon, authenticated, service_role;
create trigger booking_notify_after_insert after insert on public.crm_calendar_events
  for each row when (new.notifications_status = 'pending')
  execute function booking_private.enqueue_booking_notification();
