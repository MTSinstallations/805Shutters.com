-- Regression test for amend_sent_quote_presentation. Runs inside one
-- transaction and always ends by raising, so nothing persists. Point it at a
-- delivered, unsigned quote with :quote_id / :design_id substituted.
do $test$
declare
  v_quote constant uuid := '__QUOTE__';
  v_design constant uuid := '__DESIGN__';
  v_actor uuid := (select id from public.crm_profiles where lower(email)='805shutters@gmail.com' and active);
  v_patch jsonb := '__PATCH__'::jsonb;
  v_result jsonb; v_crm uuid; v_total_before numeric; v_total_after numeric;
  v_log text := ''; v_unsent uuid; v_signed uuid; v_code text;
begin
  select crm_quote_id into v_crm from public.sales_quote_v2_deliveries where quote_id=v_quote;
  select quote_total into v_total_before from public.crm_quotes where id=v_crm;

  -- 1. Not the service role.
  perform set_config('request.jwt.claims','{"role":"authenticated"}',true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  begin perform public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0001','t',v_patch);
    v_log:=v_log||' FAIL:non-service-allowed';
  exception when others then v_log:=v_log||' ok:non-service('||sqlstate||')'; end;
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform set_config('request.jwt.claim.role','service_role',true);

  -- 2. Price field smuggled into a design entry.
  begin perform public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0002','t',
      jsonb_build_object('designs',jsonb_build_array(jsonb_build_object('designId',v_design,'unitPrice','1'))));
    v_log:=v_log||' FAIL:price-key-allowed';
  exception when others then v_log:=v_log||' ok:price-key('||sqlstate||')'; end;
  -- 3. Pricing selection key.
  begin perform public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0003','t',
      jsonb_build_object('designs',jsonb_build_array(jsonb_build_object('designId',v_design,'selections',jsonb_build_object('louver_size','4')))));
    v_log:=v_log||' FAIL:louver-allowed';
  exception when others then v_log:=v_log||' ok:louver('||sqlstate||')'; end;
  -- 4. Design from another quote.
  begin perform public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0004','t',
      jsonb_build_object('designs',jsonb_build_array(jsonb_build_object('designId',gen_random_uuid(),'fabric','x'))));
    v_log:=v_log||' FAIL:foreign-design-allowed';
  exception when others then v_log:=v_log||' ok:foreign-design('||sqlstate||')'; end;
  -- 5. Non-staff actor.
  begin perform public.amend_sent_quote_presentation(v_quote,gen_random_uuid(),'test-key-0005','t',v_patch);
    v_log:=v_log||' FAIL:non-staff-allowed';
  exception when others then v_log:=v_log||' ok:non-staff('||sqlstate||')'; end;
  -- 6. An unsent draft.
  select id into v_unsent from public.sales_quotes where quote_v2_delivery_id is null limit 1;
  begin perform public.amend_sent_quote_presentation(v_unsent,v_actor,'test-key-0006','t','{"quoteNotes":"x"}');
    v_log:=v_log||' FAIL:unsent-allowed';
  exception when others then v_log:=v_log||' ok:unsent('||sqlstate||')'; end;
  -- 7. A signed contract.
  select id into v_signed from public.sales_quotes where quote_v2_delivery_id is not null and signed_at is not null limit 1;
  if v_signed is not null then
    begin perform public.amend_sent_quote_presentation(v_signed,v_actor,'test-key-0007','t','{"quoteNotes":"x"}');
      v_log:=v_log||' FAIL:signed-allowed';
    exception when others then v_log:=v_log||' ok:signed('||sqlstate||')'; end;
  else v_log:=v_log||' skip:no-signed-fixture'; end if;

  -- 8. The real amendment.
  v_result:=public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0008','test run',v_patch);
  select quote_total into v_total_after from public.crm_quotes where id=v_crm;
  v_log:=v_log||' total:'||v_total_before||'->'||v_total_after;
  v_log:=v_log||' crmNotes:'||coalesce((select notes from public.crm_quotes where id=v_crm),'null');
  v_log:=v_log||' crmFabric:'||coalesce((select fabric from public.crm_quote_designs where id=v_design),'null');
  v_log:=v_log||' sel:'||coalesce((select (details#>'{quote_v2_customer_configuration,selections}')::text from public.crm_quote_designs where id=v_design),'null');
  v_log:=v_log||' whiteLeft:'||(select count(*) from (
      select notes t from public.crm_quotes where id=v_crm
      union all select installer_notes from public.sales_quotes where id=v_quote
      union all select concat_ws(' ',fabric,notes,details::text) from public.crm_quote_designs where id=v_design
      union all select concat_ws(' ',material,fabric,notes,options_json::text) from public.sales_quote_designs where id=v_design) x
    where t ilike '%white%');
  -- 9. Replay and key reuse.
  v_log:=v_log||' replay:'||(public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0008','test run',v_patch)->>'replayed');
  begin perform public.amend_sent_quote_presentation(v_quote,v_actor,'test-key-0008','test run','{"quoteNotes":"other"}');
    v_log:=v_log||' FAIL:key-reuse-allowed';
  exception when others then v_log:=v_log||' ok:key-reuse('||sqlstate||')'; end;
  -- 10. Ledger is append-only.
  begin update public.sales_quote_presentation_amendments set reason='x' where sales_quote_id=v_quote;
    v_log:=v_log||' FAIL:ledger-mutable';
  exception when others then v_log:=v_log||' ok:ledger-append-only('||sqlstate||')'; end;
  -- 11. Freeze still holds outside the RPC.
  begin update public.crm_quote_designs set fabric='White' where id=v_design;
    v_log:=v_log||' FAIL:freeze-off';
  exception when others then v_log:=v_log||' ok:freeze-held('||sqlstate||')'; end;

  raise exception 'TEST_RESULT:%', v_log;
end $test$;
