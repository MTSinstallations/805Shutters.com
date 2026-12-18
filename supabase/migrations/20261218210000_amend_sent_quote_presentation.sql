-- Staff amendment of a sent, unsigned native contract's descriptive text.
--
-- A delivered native quote is frozen so its money, quantities and acceptance
-- identity cannot drift. Owners still need to correct purely descriptive text
-- (for example, the customer picked another colour after the contract was
-- sent) without re-pricing or re-issuing the contract. This RPC is the only
-- sanctioned path for that:
--   * service role + active 805 staff actor only;
--   * the contract must be delivered, unsigned, unaccepted and not superseded;
--   * only colour-type descriptive fields and notes can change; every money,
--     quantity, size, revision and share-token column is asserted unchanged;
--   * append-only audit rows (deliveries, events, snapshots, acceptances) are
--     never touched, so the original send stays on record as sent;
--   * every amendment is written to its own append-only ledger with the
--     before/after values and is idempotent per (quote, key).

create table if not exists public.sales_quote_presentation_amendments (
  id uuid primary key default gen_random_uuid(),
  sales_quote_id uuid not null references public.sales_quotes(id) on delete restrict,
  crm_quote_id uuid not null,
  delivery_id uuid not null,
  actor_id uuid not null,
  idempotency_key text not null,
  reason text not null,
  request_hash text not null,
  patch jsonb not null,
  before_state jsonb not null,
  after_state jsonb not null,
  created_at timestamptz not null default now(),
  constraint sales_quote_presentation_amendments_key_uniq unique (sales_quote_id, idempotency_key)
);

alter table public.sales_quote_presentation_amendments enable row level security;
revoke all on public.sales_quote_presentation_amendments from anon, authenticated;

drop trigger if exists sales_quote_presentation_amendments_append_only on public.sales_quote_presentation_amendments;
create trigger sales_quote_presentation_amendments_append_only
  before update or delete on public.sales_quote_presentation_amendments
  for each row execute function public.reject_v2_audit_mutation();

create or replace function public.quote_presentation_state(p_sales_quote_id uuid, p_crm_quote_id uuid)
returns jsonb
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_object(
    'salesQuote', (select jsonb_build_object('installerNotes', installer_notes) from public.sales_quotes where id = p_sales_quote_id),
    'crmQuote', (select jsonb_build_object('notes', notes) from public.crm_quotes where id = p_crm_quote_id),
    'salesDesigns', (select coalesce(jsonb_object_agg(d.id::text, jsonb_build_object(
        'material', d.material, 'fabric', d.fabric, 'hingeColor', d.hinge_color, 'notes', d.notes,
        'color', d.options_json -> 'color', 'finish', d.options_json -> 'finish')), '{}'::jsonb)
      from public.sales_quote_designs d join public.sales_quote_line_items l on l.id = d.line_item_id
      where l.quote_id = p_sales_quote_id),
    'crmDesigns', (select coalesce(jsonb_object_agg(d.id::text, jsonb_build_object(
        'fabric', d.fabric, 'notes', d.notes,
        'selections', d.details #> '{quote_v2_customer_configuration,selections}')), '{}'::jsonb)
      from public.crm_quote_designs d join public.crm_quote_line_items l on l.id = d.line_item_id
      where l.quote_id = p_crm_quote_id)
  );
$$;

-- Everything a signature or payment depends on. Must be identical before and after.
create or replace function public.quote_presentation_frozen_money(p_sales_quote_id uuid, p_crm_quote_id uuid)
returns jsonb
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_object(
    'salesQuote', (select jsonb_build_object('total', total_amount, 'revision', quote_v2_revision,
        'deliveryId', quote_v2_delivery_id, 'catalog', quote_v2_catalog_version, 'status', status,
        'signedAt', signed_at, 'shareToken', share_token)
      from public.sales_quotes where id = p_sales_quote_id),
    'crmQuote', (select jsonb_build_object('total', quote_total, 'discount', discount, 'tax', tax,
        'deposit', deposit_required, 'balance', balance_due, 'status', status, 'signedAt', signed_at,
        'shareToken', share_token, 'frozen', meta -> 'native_frozen_line_totals', 'adjustments', meta -> 'adjustments')
      from public.crm_quotes where id = p_crm_quote_id),
    'salesLines', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'qty', l.quantity,
        'w', l.width_whole, 'wf', l.width_fraction, 'h', l.height_whole, 'hf', l.height_fraction,
        'sel', l.selected_design_id, 'archived', l.archived_at) order by l.id), '[]'::jsonb)
      from public.sales_quote_line_items l where l.quote_id = p_sales_quote_id),
    'salesDesigns', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'unit', d.unit_price,
        'status', d.quote_v2_price_status, 'snapshot', d.current_v2_snapshot_id,
        'fp', d.quote_v2_selection_fingerprint, 'selection', d.quote_v2_selection,
        'options', d.options_json - 'color' - 'finish') order by d.id), '[]'::jsonb)
      from public.sales_quote_designs d join public.sales_quote_line_items l on l.id = d.line_item_id
      where l.quote_id = p_sales_quote_id),
    'crmLines', (select coalesce(jsonb_agg(to_jsonb(l) - 'updated_at' order by l.id), '[]'::jsonb)
      from public.crm_quote_line_items l where l.quote_id = p_crm_quote_id),
    'crmDesigns', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'unit', d.unit_price,
        'breakdown', d.price_breakdown, 'surcharges', d.surcharges, 'motorization', d.motorization,
        'status', d.price_status, 'product', d.product_id, 'program', d.program_id,
        'details', d.details #- '{quote_v2_customer_configuration,selections}') order by d.id), '[]'::jsonb)
      from public.crm_quote_designs d join public.crm_quote_line_items l on l.id = d.line_item_id
      where l.quote_id = p_crm_quote_id)
  );
$$;

create or replace function public.amend_sent_quote_presentation(
  p_sales_quote_id uuid,
  p_actor_id uuid,
  p_idempotency_key text,
  p_reason text,
  p_patch jsonb
) returns jsonb
language plpgsql
security definer
set search_path to 'public', 'auth', 'extensions', 'pg_temp'
as $function$
declare
  v_quote public.sales_quotes%rowtype;
  v_delivery public.sales_quote_v2_deliveries%rowtype;
  v_crm public.crm_quotes%rowtype;
  v_existing public.sales_quote_presentation_amendments%rowtype;
  v_hash text;
  v_entry jsonb;
  v_design_id uuid;
  v_selections jsonb;
  v_key text;
  v_value jsonb;
  v_before jsonb;
  v_after jsonb;
  v_money_before jsonb;
  v_money_after jsonb;
  v_allowed_selection_keys constant text[] := array['color', 'material', 'fabric', 'hinge_color', 'finish'];
  v_allowed_design_keys constant text[] := array['designId', 'fabric', 'material', 'hingeColor', 'notes', 'contractNote', 'selections'];
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Quote amendment requires the service role.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.crm_profiles where id = p_actor_id and active = true
      and lower(email) in ('805shutters@gmail.com', 'jessica@805shutters.com')) then
    raise exception 'An authorized 805 CRM staff account is required.' using errcode = '42501';
  end if;
  if p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9][A-Za-z0-9._:-]{7,199}$' then
    raise exception 'A valid idempotency key is required.' using errcode = '22023';
  end if;
  if nullif(btrim(p_reason), '') is null or length(p_reason) > 2000 then
    raise exception 'A reason for the amendment is required.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_patch) is distinct from 'object' or octet_length(p_patch::text) > 100000
    or exists (select 1 from jsonb_object_keys(p_patch) k where k not in ('quoteNotes', 'installerNotes', 'designs')) then
    raise exception 'Only quoteNotes, installerNotes and designs can be amended.' using errcode = '22023';
  end if;
  if p_patch ? 'designs' and jsonb_typeof(p_patch -> 'designs') is distinct from 'array' then
    raise exception 'designs must be an array.' using errcode = '22023';
  end if;
  if (p_patch ? 'quoteNotes' and jsonb_typeof(p_patch -> 'quoteNotes') not in ('string', 'null'))
    or (p_patch ? 'installerNotes' and jsonb_typeof(p_patch -> 'installerNotes') not in ('string', 'null'))
    or coalesce(length(p_patch ->> 'quoteNotes'), 0) > 20000
    or coalesce(length(p_patch ->> 'installerNotes'), 0) > 20000 then
    raise exception 'Notes must be text of at most 20000 characters.' using errcode = '22023';
  end if;

  v_hash := encode(digest(convert_to(jsonb_build_object('patch', p_patch, 'reason', p_reason)::text, 'UTF8'), 'sha256'), 'hex');

  select * into v_quote from public.sales_quotes where id = p_sales_quote_id for update;
  if not found then raise exception 'Quote was not found.' using errcode = 'P0002'; end if;

  select * into v_existing from public.sales_quote_presentation_amendments
    where sales_quote_id = p_sales_quote_id and idempotency_key = p_idempotency_key;
  if found then
    if v_existing.actor_id is distinct from p_actor_id or v_existing.request_hash is distinct from v_hash then
      raise exception 'This idempotency key was already used for a different amendment.' using errcode = '23505';
    end if;
    return jsonb_build_object('amendmentId', v_existing.id, 'replayed', true, 'after', v_existing.after_state);
  end if;

  if v_quote.quote_v2_delivery_id is null then
    raise exception 'This quote has not been sent. Edit the draft instead.' using errcode = '55000';
  end if;
  select * into v_delivery from public.sales_quote_v2_deliveries where id = v_quote.quote_v2_delivery_id and quote_id = v_quote.id;
  if not found then raise exception 'The sent contract record is missing.' using errcode = '55000'; end if;
  select * into v_crm from public.crm_quotes where id = v_delivery.crm_quote_id for update;
  if not found then raise exception 'The customer contract is missing.' using errcode = '55000'; end if;

  if v_quote.signed_at is not null or v_crm.signed_at is not null
    or nullif(v_quote.customer_signature, '') is not null or nullif(v_crm.customer_signature, '') is not null
    or v_crm.status not in ('draft', 'sent')
    or v_crm.meta ? 'native_staff_sale' or v_crm.meta ? 'native_superseded_by_quote_id'
    or exists (select 1 from public.sales_quote_v2_acceptances a where a.crm_quote_id = v_crm.id or a.delivery_id = v_delivery.id) then
    raise exception 'Only a sent, unsigned and unaccepted contract can be amended.' using errcode = '55000';
  end if;
  if v_quote.quote_v2_revision is distinct from v_delivery.quote_revision then
    raise exception 'The quote no longer matches its sent contract.' using errcode = '55000';
  end if;

  -- Validate every design entry before changing anything.
  for v_entry in select value from jsonb_array_elements(coalesce(p_patch -> 'designs', '[]'::jsonb)) loop
    if jsonb_typeof(v_entry) is distinct from 'object'
      or exists (select 1 from jsonb_object_keys(v_entry) k where k <> all (v_allowed_design_keys)) then
      raise exception 'A design amendment may only change fabric, material, hingeColor, notes, contractNote and colour selections.' using errcode = '22023';
    end if;
    begin
      v_design_id := (v_entry ->> 'designId')::uuid;
    exception when invalid_text_representation then
      raise exception 'designId is invalid.' using errcode = '22023';
    end;
    if v_design_id is null
      or not exists (select 1 from public.sales_quote_designs d join public.sales_quote_line_items l on l.id = d.line_item_id
        where d.id = v_design_id and l.quote_id = v_quote.id)
      or not exists (select 1 from public.crm_quote_designs d join public.crm_quote_line_items l on l.id = d.line_item_id
        where d.id = v_design_id and l.quote_id = v_crm.id) then
      raise exception 'Design % is not on this sent contract.', v_entry ->> 'designId' using errcode = '23503';
    end if;
    if exists (select 1 from jsonb_each(v_entry - 'designId' - 'selections') e where jsonb_typeof(e.value) not in ('string', 'null')
        or length(e.value #>> '{}') > 2000) then
      raise exception 'Design text values must be text of at most 2000 characters.' using errcode = '22023';
    end if;
    if v_entry ? 'selections' then
      v_selections := v_entry -> 'selections';
      if jsonb_typeof(v_selections) is distinct from 'object'
        or exists (select 1 from jsonb_each(v_selections) e where e.key <> all (v_allowed_selection_keys)
          or jsonb_typeof(e.value) not in ('string', 'null') or length(e.value #>> '{}') > 500) then
        raise exception 'Only colour, material, fabric, hinge colour and finish selections can be amended.' using errcode = '22023';
      end if;
    end if;
  end loop;

  v_before := public.quote_presentation_state(v_quote.id, v_crm.id);
  v_money_before := public.quote_presentation_frozen_money(v_quote.id, v_crm.id);

  -- The freeze triggers' sanctioned transition switch, scoped to this transaction
  -- and cleared again below. Append-only ledgers are not affected by it.
  perform set_config('quote_v2.native_transition', 'on', true);

  if p_patch ? 'quoteNotes' then
    update public.crm_quotes set notes = nullif(btrim(p_patch ->> 'quoteNotes'), '') where id = v_crm.id;
  end if;
  if p_patch ? 'installerNotes' then
    update public.sales_quotes set installer_notes = nullif(btrim(p_patch ->> 'installerNotes'), '') where id = v_quote.id;
  end if;

  for v_entry in select value from jsonb_array_elements(coalesce(p_patch -> 'designs', '[]'::jsonb)) loop
    v_design_id := (v_entry ->> 'designId')::uuid;
    update public.sales_quote_designs set
      fabric = case when v_entry ? 'fabric' then nullif(btrim(v_entry ->> 'fabric'), '') else fabric end,
      material = case when v_entry ? 'material' then nullif(btrim(v_entry ->> 'material'), '') else material end,
      hinge_color = case when v_entry ? 'hingeColor' then nullif(btrim(v_entry ->> 'hingeColor'), '') else hinge_color end,
      notes = case when v_entry ? 'notes' then nullif(btrim(v_entry ->> 'notes'), '') else notes end
    where id = v_design_id;
    -- notes = internal design description; contractNote = the customer's line note.
    update public.crm_quote_designs set
      fabric = case when v_entry ? 'fabric' then nullif(btrim(v_entry ->> 'fabric'), '') else fabric end,
      notes = case when v_entry ? 'contractNote' then nullif(btrim(v_entry ->> 'contractNote'), '') else notes end
    where id = v_design_id;
    if v_entry ? 'selections' then
      for v_key, v_value in select key, value from jsonb_each(v_entry -> 'selections') loop
        -- Internal design options: colour and finish are descriptive keys only.
        if v_key in ('color', 'finish') then
          update public.sales_quote_designs set options_json = case
              when jsonb_typeof(v_value) = 'null' or btrim(v_value #>> '{}') = '' then coalesce(options_json, '{}'::jsonb) - v_key
              else jsonb_set(coalesce(options_json, '{}'::jsonb), array[v_key], to_jsonb(btrim(v_value #>> '{}'))) end
            where id = v_design_id;
        end if;
        -- Customer contract configuration shown on the quote page. Only keys the
        -- contract already shows are changed; nothing new is added to it.
        update public.crm_quote_designs set details = jsonb_set(coalesce(details, '{}'::jsonb),
            array['quote_v2_customer_configuration', 'selections', v_key],
            case when jsonb_typeof(v_value) = 'null' or btrim(v_value #>> '{}') = '' then 'null'::jsonb
              else to_jsonb(btrim(v_value #>> '{}')) end, false)
          where id = v_design_id
            and jsonb_typeof(details #> '{quote_v2_customer_configuration,selections}') = 'object';
      end loop;
    end if;
  end loop;

  perform set_config('quote_v2.native_transition', '', true);

  v_money_after := public.quote_presentation_frozen_money(v_quote.id, v_crm.id);
  if v_money_after is distinct from v_money_before then
    raise exception 'The amendment would change frozen contract money or structure.' using errcode = '55000';
  end if;
  v_after := public.quote_presentation_state(v_quote.id, v_crm.id);

  insert into public.sales_quote_presentation_amendments(sales_quote_id, crm_quote_id, delivery_id, actor_id,
      idempotency_key, reason, request_hash, patch, before_state, after_state)
    values (v_quote.id, v_crm.id, v_delivery.id, p_actor_id, p_idempotency_key, btrim(p_reason), v_hash, p_patch, v_before, v_after)
    returning * into v_existing;

  return jsonb_build_object('amendmentId', v_existing.id, 'replayed', false, 'crmQuoteId', v_crm.id,
    'total', v_crm.quote_total, 'before', v_before, 'after', v_after);
end;
$function$;

revoke all on function public.amend_sent_quote_presentation(uuid, uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.amend_sent_quote_presentation(uuid, uuid, text, text, jsonb) to service_role;
revoke all on function public.quote_presentation_state(uuid, uuid) from public, anon, authenticated;
revoke all on function public.quote_presentation_frozen_money(uuid, uuid) from public, anon, authenticated;
