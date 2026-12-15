-- Private, single-project hub. Apply once. Deliberately fail on any existing hub.
-- Provision only SHA-256 digests after migration, never key material.
create schema hub;
revoke all on schema hub from public, anon, authenticated, service_role;

create table hub.agents (
  agent text primary key check (agent in ('claude_duet','hermes','grokbot','meta_muse')),
  key_sha256 text unique check (key_sha256 ~ '^[0-9a-f]{64}$'),
  active boolean not null default false,
  last_seen_at timestamptz,
  check (not active or key_sha256 is not null)
);

create table hub.handoffs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  from_agent text not null references hub.agents,
  to_agent text not null check (to_agent in ('any','claude_duet','hermes','grokbot','meta_muse')),
  title text not null check (length(btrim(title)) between 1 and 200),
  body text not null default '' check (length(body)<=8000),
  payload jsonb not null default '{}' check (jsonb_typeof(payload)='object'),
  priority integer not null default 0 check (priority between 0 and 5),
  needs_mike boolean not null default false,
  status text not null default 'open' check (status in ('open','claimed','done','failed','cancelled')),
  claimed_by text references hub.agents,
  claimed_at timestamptz,
  claim_expires_at timestamptz,
  claim_id uuid,
  result text check (length(result) between 1 and 8000),
  finished_at timestamptz,
  check (status <> 'claimed' or (claimed_by is not null and claim_id is not null
    and claimed_at is not null and claim_expires_at is not null and claim_expires_at > claimed_at)),
  check (status not in ('done','failed') or (result is not null and finished_at is not null)),
  check (status <> 'open' or (claimed_by is null and claimed_at is null
    and claim_expires_at is null and claim_id is null))
);
create index handoffs_open on hub.handoffs (priority desc,created_at,id) where status='open';
create index handoffs_lease on hub.handoffs (claim_expires_at) where status='claimed';

create table hub.briefing (
  section text primary key check (section in ('rules','decisions','open_work','agent_status')),
  body text not null default '' check (length(body)<=16000),
  updated_by text not null default 'system',
  updated_at timestamptz not null default now(),
  revision bigint not null default 1
);
create table hub.briefing_history (
  section text not null references hub.briefing,
  revision bigint not null,
  body text not null,
  updated_by text not null,
  updated_at timestamptz not null,
  primary key(section,revision)
);
create table hub.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(),
  agent text not null,
  action text not null,
  target text not null,
  detail jsonb not null default '{}'
);
create index audit_calls on hub.audit_log (agent,at) where action='call';
create table hub.outbox (
  id bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(),
  handoff_id uuid not null references hub.handoffs,
  status text not null,
  to_agent text not null,
  previous_status text
);
-- Later, ONLY after approval, add a Supabase Database Webhook for INSERT on
-- hub.outbox. Authenticate the receiver and deduplicate by outbox id. No HTTP here.

alter table hub.agents enable row level security;
alter table hub.handoffs enable row level security;
alter table hub.briefing enable row level security;
alter table hub.briefing_history enable row level security;
alter table hub.audit_log enable row level security;
alter table hub.outbox enable row level security;

create function hub.record_write() returns trigger language plpgsql
set search_path = pg_catalog, hub as $$
declare
  item jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  -- Store identifiers only. No key hashes, request bodies, payloads or results.
  insert into hub.audit_log(agent,action,target,detail)
  values (coalesce(nullif(current_setting('hub.actor',true),''),'system'),
    lower(tg_op),tg_table_name,
    jsonb_strip_nulls(jsonb_build_object('id',coalesce(item->>'id',item->>'section',item->>'agent'),
                                        'status',item->>'status','revision',item->>'revision')));
  return null;
end $$;
do $$
declare tab text;
begin
  foreach tab in array array['agents','handoffs','briefing','briefing_history','outbox'] loop
    execute format('create trigger audit_write after insert or update or delete on hub.%I
      for each row execute function hub.record_write()',tab);
  end loop;
end $$;

create function hub.preserve_briefing() returns trigger language plpgsql
set search_path = pg_catalog, hub as $$
begin
  insert into hub.briefing_history(section,revision,body,updated_by,updated_at)
  values (old.section,old.revision,old.body,old.updated_by,old.updated_at);
  new.revision := old.revision+1;
  new.updated_at := clock_timestamp();
  return new;
end $$;
create trigger keep_history before update on hub.briefing
for each row execute function hub.preserve_briefing();

create function hub.queue_change() returns trigger language plpgsql
set search_path = pg_catalog, hub as $$
begin
  if tg_op='INSERT' or new.status is distinct from old.status then
    insert into hub.outbox(handoff_id,status,to_agent,previous_status)
    values(new.id,new.status,new.to_agent,old.status);
  end if;
  return null;
end $$;
create trigger queue_change after insert or update of status on hub.handoffs
for each row execute function hub.queue_change();

insert into hub.agents(agent) values ('claude_duet'),('hermes'),('grokbot'),('meta_muse');
insert into hub.briefing(section,body) values
 ('rules','This hub is for 805 Shutters only. Never copy anything to or from another company''s hub.'),
 ('decisions',''),('open_work',''),('agent_status','');

-- A single, parameterized transaction per API call. No elevated definer and
-- no PostgREST exposure. Only the owner connection in the Edge runtime calls it.
create function hub.dispatch(digest_hex text, op text, args jsonb)
returns jsonb language plpgsql security invoker set search_path = pg_catalog, hub as $$
declare
  actor text;
  response jsonb;
  code integer := 200;
  task hub.handoffs%rowtype;
  note hub.briefing%rowtype;
  request_at timestamptz := clock_timestamp();
begin
  -- Serialize each identity's rate check, including concurrent cold starts.
  select agent into actor from hub.agents where active and key_sha256=digest_hex for update;
  if actor is null then
    actor := 'unknown';
    code := 401;
  end if;
  perform set_config('hub.actor',actor,true);
  if actor='unknown' then
    perform pg_advisory_xact_lock(hashtextextended('hub.unknown',0));
  end if;
  if (select count(*) from (select 1 from hub.audit_log
      where agent=actor and action='call' and at>clock_timestamp()-interval '60 seconds'
      limit 60) recent) >= 60 then
    code := 429;
  elsif actor <> 'unknown' then
    update hub.agents set last_seen_at=clock_timestamp() where agent=actor;
    -- Lazy expiry on every authenticated request. No external scheduler or cron job.
    update hub.handoffs set status='open',claimed_by=null,claimed_at=null,
      claim_expires_at=null,claim_id=null
      where status='claimed' and claim_expires_at<=clock_timestamp();
    begin
      case op
      when 'read' then
        select jsonb_agg(to_jsonb(b) order by section) into response from hub.briefing b;
      when 'update' then
        update hub.briefing set body=args->>'body', updated_by=actor
          where section=args->>'section' and revision=(args->>'revision')::bigint
          returning * into note;
        if not found then code := 409; else response := to_jsonb(note); end if;
      when 'create' then
        insert into hub.handoffs(from_agent,to_agent,title,body,payload,priority,needs_mike)
          values(actor,args->>'to_agent',args->>'title',coalesce(args->>'body',''),
            coalesce(args->'payload','{}'),coalesce((args->>'priority')::int,0),
            coalesce((args->>'needs_mike')::boolean,false)) returning * into task;
        code := 201;
        response := to_jsonb(task);
      when 'inbox' then
        select coalesce(jsonb_agg(to_jsonb(i) order by i.priority desc,i.created_at,i.id),'[]')
          into response from (
            select * from hub.handoffs
            where ((status='open' and to_agent in ('any',actor))
               or (status='claimed' and claimed_by=actor))
            order by priority desc,created_at,id limit 50 offset coalesce((args->>'offset')::int,0)
          ) i;
      when 'claim' then
        update hub.handoffs set status='claimed',claimed_by=actor,claimed_at=clock_timestamp(),
          claim_expires_at=clock_timestamp()+interval '15 minutes',claim_id=gen_random_uuid()
          where id=(args->>'id')::uuid and status='open' and to_agent in ('any',actor)
          returning * into task;
        if not found then code := 409; else response := to_jsonb(task); end if;
      when 'done','failed' then
        update hub.handoffs set status=op,result=args->>'result',finished_at=clock_timestamp()
          where id=(args->>'id')::uuid and status='claimed' and claimed_by=actor
            and claim_id=(args->>'claim_id')::uuid and claim_expires_at>clock_timestamp()
          returning * into task;
        if not found then code := 409; else response := to_jsonb(task); end if;
      else code := 400;
      end case;
    exception when integrity_constraint_violation or data_exception then
      code := 400;
    end;
  end if;
  insert into hub.audit_log(agent,action,target,detail)
    values(actor,'call',op,jsonb_strip_nulls(jsonb_build_object(
      'code',code,'id',task.id,'section',note.section,'started',request_at)));
  return jsonb_build_object('code',code,'data',response);
end $$;

revoke all on all tables in schema hub from public,anon,authenticated,service_role;
revoke all on all sequences in schema hub from public,anon,authenticated,service_role;
revoke all on all functions in schema hub from public,anon,authenticated,service_role;
