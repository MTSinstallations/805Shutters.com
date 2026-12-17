-- Run as database owner on a freshly migrated, unprovisioned test instance.
-- Fail closed on provisioned environments. All fixture changes roll back.
begin;
do $$
declare
  sender text := encode(sha256(gen_random_uuid()::text::bytea),'hex');
  recipient text := encode(sha256(gen_random_uuid()::text::bytea),'hex');
  job jsonb;
  claim jsonb;
  newer jsonb;
  states text[];
begin
  if exists (select from hub.agents where active or key_sha256 is not null)
     or exists (select from hub.handoffs)
     or exists (select from hub.briefing where revision<>1)
  then raise exception 'Use an empty test hub only'; end if;
  if exists (select from pg_class where relnamespace='hub'::regnamespace
    and relkind='r' and (not relrowsecurity or has_table_privilege('anon',oid,'SELECT')
    or has_table_privilege('authenticated',oid,'SELECT'))) then
    raise exception 'Unprotected hub'; end if;
  update hub.agents set active=true,
    key_sha256=case agent when 'hermes' then sender else recipient end
    where agent in ('hermes','grokbot');
  if hub.dispatch(null,'read','{}')->>'code' <> '401'
    or hub.dispatch(sender,'read','{}')->>'code'<>'200' then raise exception 'Auth'; end if;
  job := hub.dispatch(sender,'create','{"to_agent":"grokbot","title":"test"}')->'data';
  if job->>'from_agent' is distinct from 'hermes'
    or hub.dispatch(sender,'claim',job)->>'code'<>'409' then raise exception 'Assignment'; end if;
  claim := hub.dispatch(recipient,'claim',job)->'data';
  if claim->>'status' is distinct from 'claimed'
    or hub.dispatch(recipient,'claim',job)->>'code'<>'409' then raise exception 'Double claim'; end if;
  update hub.handoffs set claimed_at=now()-interval '20 minutes',
    claim_expires_at=now()-interval '1 second' where id=(job->>'id')::uuid;
  newer := hub.dispatch(recipient,'claim',job)->'data';
  if hub.dispatch(recipient,'done',claim||'{"result":"old"}'::jsonb)->>'code'<>'409'
    or hub.dispatch(recipient,'done',newer||'{"result":"ok"}'::jsonb)->>'code'<>'200'
    then raise exception 'Lease ownership'; end if;
  select array_agg(status order by id) into states from hub.outbox where handoff_id=(job->>'id')::uuid;
  if states is distinct from array['open','claimed','open','claimed','done']
    or not exists(select from hub.audit_log where action='call' and target='read' and agent='hermes')
    then raise exception 'Outbox or audit'; end if;
  perform hub.dispatch(sender,'update','{"section":"decisions","body":"test","revision":1}');
  if not exists(select from hub.briefing_history where section='decisions' and revision=1 and body='')
    or hub.dispatch(recipient,'update','{"section":"decisions","body":"stale","revision":1}')->>'code'<>'409'
    then raise exception 'Briefing revisions'; end if;
  insert into hub.audit_log(agent,action,target) select 'hermes','call','test' from generate_series(1,60);
  if hub.dispatch(sender,'read','{}')->>'code'<>'429' then raise exception 'Rate limit'; end if;
end $$;
rollback;
