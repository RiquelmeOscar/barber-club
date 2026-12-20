-- The cashier now searches by name first: "joaquin" has to find "Joaquín".
-- Same signature, so the existing grants stay as they are.
create or replace function public.list_customers(_shop uuid, _query text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  _q text := translate(lower(btrim(coalesce(_query, ''))), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun');
  _digits text := regexp_replace(coalesce(_query, ''), '\D', '', 'g');
begin
  perform assert_member(_shop);
  return (
    select coalesce(jsonb_agg(customer_json(c.id) order by c.balance desc, c.first_name), '[]')
    from (select id, balance, first_name from customers
           where shop_id = _shop and anonymized_at is null
             and (_q = '' or strpos(translate(lower(first_name), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun'), _q) > 0
                  or (_digits <> '' and strpos(phone_e164, _digits) > 0))
           order by balance desc, first_name limit 200) c);
end $$;
