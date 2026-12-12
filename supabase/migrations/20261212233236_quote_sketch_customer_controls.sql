-- Changes the customer projection only. No quote, order, price, or stored payload updates.
do $migration$
declare
  definition text := pg_get_functiondef('public.quote_v2_customer_safe_configuration(jsonb)'::regprocedure);
  field_marker constant text := 'v_allowed_keys constant text[] := array[';
  options_marker constant text := '  if (p_selection -> ''options'') ? ''expedited'' then';
  alias_body constant text := $aliases$
  -- quote_sketch_controls_v1. Only copy an unambiguous recorded choice if the
  -- customer-facing field is absent. Never copy whole vendor records.
  for v_key, v_value in
    select a.target, to_jsonb(min(item.val #>> '{}'))
    from (values
      ('control_type', array['control_system','sundance_cellular_system','sundance_shade_control','sundance_sheerview_control','sundance_walden_control','sundance_portfolio_control','sundance_zebra_control']),
      ('control_side', array['sundance_shade_wand','sundance_shade_control_side','sundance_blind_wand','stock_vertical_wand_side','wand_side']),
      ('draw_direction', array['sundance_vertical_draw','stock_vertical_draw_side']),
      ('stacking_configuration', array['sundance_shade_stack','stack_option','sundance_cellular_stack','lotus_vertical_stack']),
      ('specialty_shape', array['sundance_cellular_shape']),
      ('motor_position', array['sundance_track_motor_position'])
    ) as a(target, keys)
    cross join lateral unnest(a.keys) as k(name)
    cross join lateral (select p_selection -> 'configuration' -> k.name) as item(val)
    where coalesce(v_safe_selections ->> a.target, '') = ''
      and jsonb_typeof(item.val) = 'string' and (item.val #>> '{}') ~ '[^[:space:]]'
    group by a.target having count(distinct item.val) = 1
  loop
    v_safe_selections := v_safe_selections || jsonb_build_object(v_key, v_value);
  end loop;

$aliases$;
begin
  if strpos(definition, 'quote_sketch_controls_v1') > 0 then return; end if;
  if array_length(string_to_array(definition, field_marker),1) <> 2
    or array_length(string_to_array(definition, options_marker),1) <> 2 then
    raise exception 'Customer projection has changed. Review before updating.';
  end if;
  definition := replace(definition, field_marker, field_marker ||
    '''sundance_shade_panel_count'',''sundance_sheerview_cord_option'',''sundance_shade_roll'',''sundance_shade_chain'',''chain_type'',''roll_type'',''split_tilt_location'',''split_tilt_height'',');
  execute replace(definition, options_marker, alias_body || options_marker);
end $migration$;
