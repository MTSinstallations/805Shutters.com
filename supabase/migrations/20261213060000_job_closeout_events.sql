-- Job close-out event. A job is closed once its final customer balance AND its
-- MTS installation invoice are both in. When a payment or the MTS invoice changes,
-- the database asks the CRM to re-check that one job. The CRM records a closed job
-- once and wakes the 805 banker once, using the bank-event webhook it already has.
-- Additive. Moves no money and sends no texts. Writes never roll back on a failed call.
--
-- Vault names this migration creates if missing (values never leave Vault):
--   job_closeout_check_url     https://www.805shutters.com/api/webhooks/job-closeout-check
--   job_closeout_check_secret  random, checked in the database by the CRM route

create table if not exists public.crm_job_closeouts (
  id uuid primary key default gen_random_uuid(),
  scope_key text not null unique,
  quote_id uuid,
  entry_id uuid,
  breakdown jsonb not null,
  closed_at timestamptz not null default now(),
  wake_status text not null default 'pending' check (
    wake_status in ('pending', 'sending', 'sent', 'failed', 'baseline')
  ),
  wake_http_status integer,
  wake_attempted_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.crm_job_closeouts is
  'One row per closed job (final balance and MTS invoice in). baseline = closed before the event went live, never sent. Service role only.';

create index if not exists crm_job_closeouts_quote_idx on public.crm_job_closeouts (quote_id);
create index if not exists crm_job_closeouts_entry_idx on public.crm_job_closeouts (entry_id);

alter table public.crm_job_closeouts enable row level security;
alter table public.crm_job_closeouts force row level security;

drop policy if exists crm_job_closeouts_service_role on public.crm_job_closeouts;
create policy crm_job_closeouts_service_role
  on public.crm_job_closeouts
  for all
  to service_role
  using (true)
  with check (true);

revoke all on public.crm_job_closeouts from public, anon, authenticated;
grant select, insert, update on public.crm_job_closeouts to service_role;

do $vault$
begin
  if not exists (select 1 from vault.secrets where name = 'job_closeout_check_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'job_closeout_check_secret',
      'Shared secret between the job close-out trigger and the CRM route.');
  end if;
  if not exists (select 1 from vault.secrets where name = 'job_closeout_check_url') then
    perform vault.create_secret('https://www.805shutters.com/api/webhooks/job-closeout-check', 'job_closeout_check_url',
      'CRM route that re-checks one job for close-out.');
  end if;
end
$vault$;

create or replace function public.job_closeout_check_secret_matches(p_secret text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_secret text;
begin
  select ds.decrypted_secret into v_secret
  from vault.decrypted_secrets ds
  where ds.name = 'job_closeout_check_secret'
  order by ds.updated_at desc nulls last, ds.created_at desc nulls last
  limit 1;
  if nullif(btrim(coalesce(v_secret, '')), '') is null or p_secret is null then
    return false;
  end if;
  return extensions.digest(p_secret, 'sha256') = extensions.digest(v_secret, 'sha256');
end
$fn$;

revoke all on function public.job_closeout_check_secret_matches(text) from public, anon, authenticated;
grant execute on function public.job_closeout_check_secret_matches(text) to service_role;

create or replace function public.wake_job_closeout_check(p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_url text;
  v_secret text;
begin
  begin
    select ds.decrypted_secret into v_url from vault.decrypted_secrets ds
    where ds.name = 'job_closeout_check_url'
    order by ds.updated_at desc nulls last, ds.created_at desc nulls last limit 1;
    select ds.decrypted_secret into v_secret from vault.decrypted_secrets ds
    where ds.name = 'job_closeout_check_secret'
    order by ds.updated_at desc nulls last, ds.created_at desc nulls last limit 1;
    if nullif(btrim(coalesce(v_url, '')), '') is null
       or nullif(btrim(coalesce(v_secret, '')), '') is null then
      return;
    end if;
    execute 'select net.http_post($1, $2, $3::jsonb, $4, $5)'
      using v_url, p_payload, '{}'::jsonb,
        jsonb_build_object('Content-Type', 'application/json', 'x-job-closeout-secret', v_secret), 60000;
  exception
    when undefined_table or invalid_schema_name then
      return;
    when others then
      raise warning 'job_closeout_check_wake_failed sqlstate=%', sqlstate;
  end;
end
$fn$;

revoke all on function public.wake_job_closeout_check(jsonb) from public, anon, authenticated, service_role;

-- Only wake for a job whose MTS invoice is matched and that has not already been sent
-- or recorded as baseline. The CRM makes the real check (balance paid, rates set).
create or replace function public.job_closeout_candidate(p_quote_id uuid, p_entry_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1 from public.crm_quote_bookkeeping_entries e
    where (e.id = p_entry_id or (p_quote_id is not null and e.quote_id = p_quote_id))
      and e.installation_match_status = 'matched'
      and coalesce(e.installation_invoice_amount, 0) > 0
  ) and not exists (
    select 1 from public.crm_job_closeouts c
    where c.wake_status in ('sent', 'baseline', 'sending')
      and ((p_quote_id is not null and c.quote_id = p_quote_id) or (p_entry_id is not null and c.entry_id = p_entry_id))
  )
$fn$;

revoke all on function public.job_closeout_candidate(uuid, uuid) from public, anon, authenticated, service_role;

create or replace function public.job_closeout_on_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if public.job_closeout_candidate(new.quote_id, new.bookkeeping_entry_id) then
    perform public.wake_job_closeout_check(jsonb_build_object('quote_id', new.quote_id, 'entry_id', new.bookkeeping_entry_id));
  end if;
  return new;
exception
  when others then
    raise warning 'job_closeout_on_payment_failed sqlstate=%', sqlstate;
    return new;
end
$fn$;

revoke all on function public.job_closeout_on_payment() from public, anon, authenticated;

drop trigger if exists crm_quote_bookkeeping_payments_job_closeout on public.crm_quote_bookkeeping_payments;
create trigger crm_quote_bookkeeping_payments_job_closeout
  after insert or update on public.crm_quote_bookkeeping_payments
  for each row execute function public.job_closeout_on_payment();

create or replace function public.job_closeout_on_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if (new.installation_match_status, new.installation_invoice_amount, new.installation_invoice_number,
      new.total_amount, new.cogs_amount)
     is distinct from
     (old.installation_match_status, old.installation_invoice_amount, old.installation_invoice_number,
      old.total_amount, old.cogs_amount)
     and public.job_closeout_candidate(new.quote_id, new.id) then
    perform public.wake_job_closeout_check(jsonb_build_object('quote_id', new.quote_id, 'entry_id', new.id));
  end if;
  return new;
exception
  when others then
    raise warning 'job_closeout_on_entry_failed sqlstate=%', sqlstate;
    return new;
end
$fn$;

revoke all on function public.job_closeout_on_entry() from public, anon, authenticated;

drop trigger if exists crm_quote_bookkeeping_entries_job_closeout on public.crm_quote_bookkeeping_entries;
create trigger crm_quote_bookkeeping_entries_job_closeout
  after update on public.crm_quote_bookkeeping_entries
  for each row execute function public.job_closeout_on_entry();
