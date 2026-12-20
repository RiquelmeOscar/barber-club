-- Each settings screen saves only what it shows: what is not sent stays as it is, so two people
-- changing different things do not overwrite each other. Same signature and grants.
-- Security invoker on purpose: RLS and column grants apply to every statement.
create or replace function public.save_settings(_shop uuid, _settings jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare
  _item jsonb;
  _i int := 0;
begin
  perform assert_manager(_shop);
  if jsonb_typeof(_settings) is distinct from 'object'
     or (_settings ? 'rewards' and jsonb_typeof(_settings -> 'rewards') <> 'array')
     or (_settings ? 'services' and jsonb_typeof(_settings -> 'services') <> 'array') then
    raise exception 'INVALID_INPUT';               -- a broken list must not wipe the saved one
  end if;

  update shops set
    name = case when _settings ? 'name' then btrim(_settings ->> 'name') else name end,
    tagline = case when _settings ? 'tagline' then nullif(btrim(_settings ->> 'tagline'), '') else tagline end,
    brand_color = case when _settings ? 'brand_color' then lower(_settings ->> 'brand_color') else brand_color end,
    pts_per_visit = case when _settings ? 'pts_per_visit' then (_settings ->> 'pts_per_visit')::int else pts_per_visit end,
    pts_per_referral = case when _settings ? 'pts_per_referral' then (_settings ->> 'pts_per_referral')::int else pts_per_referral end,
    pts_welcome = case when _settings ? 'pts_welcome' then (_settings ->> 'pts_welcome')::int else pts_welcome end,
    visit_cooldown_minutes = case when _settings ? 'visit_cooldown_minutes'
      then (_settings ->> 'visit_cooldown_minutes')::int else visit_cooldown_minutes end
  where id = _shop;

  if _settings ? 'rewards' then
    -- Rewards are retired, not deleted: past redemptions point to them.
    update rewards set active = false
     where shop_id = _shop and active
       and id not in (select (r ->> 'id')::uuid from jsonb_array_elements(_settings -> 'rewards') r
                       where r ->> 'id' is not null);
    for _item in select * from jsonb_array_elements(_settings -> 'rewards') loop
      _i := _i + 1;
      if _item ->> 'id' is null then
        insert into rewards (shop_id, name, description, cost, sort)
        values (_shop, btrim(_item ->> 'name'), nullif(btrim(_item ->> 'description'), ''),
                (_item ->> 'cost')::int, _i);
      else
        update rewards set name = btrim(_item ->> 'name'),
               description = nullif(btrim(_item ->> 'description'), ''),
               cost = (_item ->> 'cost')::int, sort = _i, active = true
         where id = (_item ->> 'id')::uuid and shop_id = _shop;
        if not found then raise exception 'INVALID_INPUT'; end if;
      end if;
    end loop;
  end if;

  if _settings ? 'services' then
    _i := 0;
    delete from services
     where shop_id = _shop
       and id not in (select (r ->> 'id')::uuid from jsonb_array_elements(_settings -> 'services') r
                       where r ->> 'id' is not null);
    for _item in select * from jsonb_array_elements(_settings -> 'services') loop
      _i := _i + 1;
      if _item ->> 'id' is null then
        insert into services (shop_id, name, price, sort)
        values (_shop, btrim(_item ->> 'name'), (_item ->> 'price')::int, _i);
      else
        update services set name = btrim(_item ->> 'name'), price = (_item ->> 'price')::int, sort = _i
         where id = (_item ->> 'id')::uuid and shop_id = _shop;
        if not found then raise exception 'INVALID_INPUT'; end if;
      end if;
    end loop;
  end if;
end $$;
