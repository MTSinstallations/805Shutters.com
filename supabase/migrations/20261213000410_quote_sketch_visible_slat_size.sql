-- Add one public physical selection, never the underlying vendor record.
do $migration$
declare
  definition text := pg_get_functiondef('public.quote_v2_customer_safe_configuration(jsonb)'::regprocedure);
  marker constant text := 'v_allowed_keys constant text[] := array[';
begin
  if strpos(definition, '''slat_size''') > 0 then return; end if;
  if strpos(definition,'quote_sketch_controls_v1')=0 or array_length(string_to_array(definition,marker),1)<>2 then
    raise exception 'Customer configuration changed. Review the function first.';
  end if;
  execute replace(definition,marker,marker||'''slat_size'',');
end $migration$;
