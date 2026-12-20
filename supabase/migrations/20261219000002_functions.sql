-- Barber Club: transactional functions. The only way to write business data.
-- Errors are raised with a stable code as the message (docs/02). Extra data goes in DETAIL.

-- --------------------------------------------------------------- helpers
-- Internal helpers are not granted to any API role.

create function public.assert_member(_shop uuid, _owner_only boolean default false) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_member(_shop) then
    raise exception 'NOT_MEMBER';
  end if;
  if _owner_only and not is_member(_shop, '{owner}') then
    raise exception 'NOT_OWNER';
  end if;
end $$;

-- Configuration and team: owners, plus platform admins giving support.
create function public.assert_manager(_shop uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if is_platform_admin() then
    return;
  end if;
  perform assert_member(_shop, true);
end $$;

create function public.assert_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_platform_admin() then
    raise exception 'NOT_ADMIN';
  end if;
end $$;

create function public.active_shop(_shop uuid) returns public.shops
language plpgsql stable security definer set search_path = public as $$
declare _s shops;
begin
  select * into _s from shops where id = _shop;
  if _s.status is distinct from 'active' then
    raise exception 'SHOP_PAUSED';
  end if;
  return _s;
end $$;

create function public.customer_json(_customer uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', c.id, 'phone', c.phone_e164, 'first_name', c.first_name, 'balance', c.balance,
    'visits', c.visits, 'last_visit_at', c.last_visit_at, 'created_at', c.created_at)
  from customers c where c.id = _customer;
$$;

-- Serializes retries of the same attempt and returns the original result, if any.
create function public.replay(_shop uuid, _key uuid, _kind text, _customer uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare _op operations;
begin
  if _key is null then
    raise exception 'INVALID_INPUT';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(_shop::text || _key::text, 0));
  select * into _op from operations where shop_id = _shop and key = _key;
  if not found then
    return null;
  end if;
  if _op.kind <> _kind or (_customer is not null and _op.customer_id <> _customer) then
    raise exception 'INVALID_INPUT';               -- key reused for something else
  end if;
  return _op.result || jsonb_build_object(
    'customer', customer_json(_op.customer_id), 'points', _op.points, 'replayed', true);
end $$;

create function public.record_op(
  _shop uuid, _key uuid, _kind text, _customer uuid, _points int, _result jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  insert into operations (shop_id, key, kind, customer_id, points, result, created_by)
  values (_shop, _key, _kind, _customer, _points, _result, auth.uid());
  return _result || jsonb_build_object(
    'customer', customer_json(_customer), 'points', _points, 'replayed', false);
end $$;

create function public.lock_customer(_shop uuid, _customer uuid) returns public.customers
language plpgsql security definer set search_path = public as $$
declare _c customers;
begin
  select * into _c from customers
   where id = _customer and shop_id = _shop and anonymized_at is null
     for update;
  if not found then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;
  return _c;
end $$;

create function public.slugify(_name text) returns text
language sql immutable set search_path = public as $$
  select trim(both '-' from left(trim(both '-' from regexp_replace(
    translate(lower(_name), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc'),
    '[^a-z0-9]+', '-', 'g')), 34));
$$;

create function public.is_reserved_slug(_slug text) returns boolean
language sql immutable set search_path = public as $$
  select _slug = any (array['admin','panel','api','login','b','tarjeta','privacidad',
                            'static','assets','www','app','invitacion','functions','auth']);
$$;

-- ------------------------------------------------------------- customers

create function public.register_customer(
  _shop uuid, _phone text, _first_name text, _consent boolean, _key uuid,
  _referrer_phone text default null, _consent_marketing boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _s shops;
  _prev jsonb;
  _name text := btrim(_first_name);
  _ref uuid;
  _ref_status text := 'none';
  _id uuid;
begin
  perform assert_member(_shop);
  _prev := replay(_shop, _key, 'register');
  if _prev is not null then return _prev; end if;
  _s := active_shop(_shop);

  if _consent is not true then
    raise exception 'CONSENT_REQUIRED';
  end if;
  if _name is null or char_length(_name) not between 1 and 40 or _name ~ '[<>[:cntrl:]]' then
    raise exception 'INVALID_NAME';
  end if;
  if _phone is null or _phone !~ '^\+[1-9][0-9]{7,14}$'
     or (_phone ~ '^\+54' and _phone !~ '^\+549[1-9][0-9]{9}$') then
    raise exception 'INVALID_PHONE';
  end if;

  if nullif(_referrer_phone, '') is not null and _s.pts_per_referral > 0 then
    if _referrer_phone = _phone then
      _ref_status := 'self';
    else
      select id into _ref from customers where shop_id = _shop and phone_e164 = _referrer_phone;
      _ref_status := case when _ref is null then 'not_found' else 'linked' end;
    end if;
  end if;

  begin
    insert into customers (shop_id, phone_e164, first_name, referred_by, consent_at, consent_marketing, created_by)
    values (_shop, _phone, _name, _ref, now(), coalesce(_consent_marketing, false), auth.uid())
    returning id into _id;
  exception when unique_violation then
    raise exception 'DUPLICATE_PHONE';
  end;

  if _s.pts_welcome > 0 then
    insert into point_events (shop_id, customer_id, type, points, idempotency_key, created_by)
    values (_shop, _id, 'welcome', _s.pts_welcome, _key::text, auth.uid());
  end if;
  return record_op(_shop, _key, 'register', _id, _s.pts_welcome,
                   jsonb_build_object('referrer', _ref_status));
end $$;

create function public.add_visit(
  _shop uuid, _customer uuid, _key uuid, _force boolean default false, _note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _s shops;
  _c customers;
  _prev jsonb;
  _why text := nullif(btrim(_note), '');
  _wait int;
  _credited boolean := false;
begin
  perform assert_member(_shop);
  _prev := replay(_shop, _key, 'visit', _customer);
  if _prev is not null then return _prev; end if;
  _s := active_shop(_shop);
  if _force then
    perform assert_member(_shop, true);
    if _why is null then raise exception 'NOTE_REQUIRED'; end if;
  end if;
  _c := lock_customer(_shop, _customer);

  -- last_visit_at, not the ledger: a visit worth 0 points leaves no ledger entry.
  if not coalesce(_force, false)
     and _c.last_visit_at > now() - make_interval(mins => _s.visit_cooldown_minutes) then
    _wait := ceil(extract(epoch from
      _c.last_visit_at + make_interval(mins => _s.visit_cooldown_minutes) - now()) / 60);
    raise exception 'COOLDOWN' using detail = _wait::text;
  end if;

  if _s.pts_per_visit > 0 then
    insert into point_events (shop_id, customer_id, type, points, note, idempotency_key, created_by)
    values (_shop, _customer, 'visit', _s.pts_per_visit, _why, _key::text, auth.uid());
  else
    update customers set visits = visits + 1, last_visit_at = now() where id = _customer;
  end if;

  -- The referrer is credited once, on the first visit of the person they brought (RN-07).
  if _c.visits = 0 and _c.referred_by is not null and _s.pts_per_referral > 0
     and exists (select 1 from customers where id = _c.referred_by and anonymized_at is null)
     and not exists (select 1 from point_events
                     where shop_id = _shop and type = 'referral' and source_customer_id = _customer) then
    insert into point_events (shop_id, customer_id, type, points, source_customer_id, idempotency_key, created_by)
    values (_shop, _c.referred_by, 'referral', _s.pts_per_referral, _customer, _key::text || ':ref', auth.uid());
    _credited := true;
  end if;

  if _force then
    insert into audit_log (shop_id, actor, action, detail)
    values (_shop, auth.uid(), 'visit.force', jsonb_build_object('customer', _customer, 'note', _why));
  end if;
  return record_op(_shop, _key, 'visit', _customer, _s.pts_per_visit,
                   jsonb_build_object('referral_credited', _credited));
end $$;

create function public.redeem_reward(_shop uuid, _customer uuid, _reward uuid, _key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _c customers;
  _r rewards;
  _prev jsonb;
begin
  perform assert_member(_shop);
  _prev := replay(_shop, _key, 'redeem', _customer);
  if _prev is not null then return _prev; end if;
  perform active_shop(_shop);
  _c := lock_customer(_shop, _customer);
  select * into _r from rewards where id = _reward and shop_id = _shop;
  if not found or not _r.active then
    raise exception 'REWARD_INACTIVE';
  end if;
  if _c.balance < _r.cost then
    raise exception 'INSUFFICIENT_POINTS';
  end if;
  -- The note keeps the name the reward had at that moment.
  insert into point_events (shop_id, customer_id, type, points, reward_id, note, idempotency_key, created_by)
  values (_shop, _customer, 'redeem', -_r.cost, _reward, _r.name, _key::text, auth.uid());
  return record_op(_shop, _key, 'redeem', _customer, -_r.cost, jsonb_build_object('reward', _r.name));
end $$;

create function public.adjust_points(_shop uuid, _customer uuid, _delta int, _note text, _key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _c customers;
  _prev jsonb;
  _why text := nullif(btrim(_note), '');
begin
  perform assert_member(_shop, true);
  _prev := replay(_shop, _key, 'adjust', _customer);
  if _prev is not null then return _prev; end if;
  perform active_shop(_shop);
  if _why is null then raise exception 'NOTE_REQUIRED'; end if;
  if char_length(_why) > 120 or coalesce(_delta, 0) = 0 then raise exception 'INVALID_INPUT'; end if;
  if _delta not between -500 and 500 then raise exception 'ADJUST_LIMIT'; end if;
  _c := lock_customer(_shop, _customer);
  if _c.balance + _delta < 0 then raise exception 'INSUFFICIENT_POINTS'; end if;
  insert into point_events (shop_id, customer_id, type, points, note, idempotency_key, created_by)
  values (_shop, _customer, 'adjust', _delta, _why, _key::text, auth.uid());
  return record_op(_shop, _key, 'adjust', _customer, _delta);
end $$;

create function public.void_event(_event uuid, _reason text, _key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _e point_events;
  _c customers;
  _prev jsonb;
  _why text := nullif(btrim(_reason), '');
begin
  select * into _e from point_events where id = _event;
  if not found then raise exception 'NOT_MEMBER'; end if;   -- do not reveal other shops' ids
  perform assert_member(_e.shop_id, true);
  _prev := replay(_e.shop_id, _key, 'void', _e.customer_id);
  if _prev is not null then return _prev; end if;
  perform active_shop(_e.shop_id);
  if _why is null then raise exception 'NOTE_REQUIRED'; end if;
  if char_length(_why) > 120 then raise exception 'INVALID_INPUT'; end if;
  _c := lock_customer(_e.shop_id, _e.customer_id);
  if _e.type = 'void' or exists (select 1 from point_events where voids_event_id = _event) then
    raise exception 'ALREADY_VOIDED';
  end if;
  if _c.balance - _e.points < 0 then raise exception 'VOID_NEGATIVE'; end if;

  insert into point_events (shop_id, customer_id, type, points, voids_event_id, note, idempotency_key, created_by)
  values (_e.shop_id, _e.customer_id, 'void', -_e.points, _event, _why, _key::text, auth.uid());

  -- A voided visit did not happen: it must not count nor keep the cooldown running.
  if _e.type = 'visit' then
    update customers set
      visits = greatest(visits - 1, 0),
      last_visit_at = greatest(
        (select max(v.created_at) from point_events v
          where v.customer_id = _c.id and v.type = 'visit'
            and not exists (select 1 from point_events x where x.voids_event_id = v.id)),
        (select max(o.created_at) from operations o
          where o.customer_id = _c.id and o.kind = 'visit' and o.points = 0))
    where id = _c.id;
  end if;
  return record_op(_e.shop_id, _key, 'void', _e.customer_id, -_e.points);
end $$;

create function public.anonymize_customer(_shop uuid, _customer uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_member(_shop, true);
  perform lock_customer(_shop, _customer);
  update customers
     set first_name = null, phone_e164 = null, consent_marketing = false, anonymized_at = now()
   where id = _customer;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'customer.anonymize', jsonb_build_object('customer', _customer));
end $$;

-- ------------------------------------------------------------ team reads

create function public.find_customer(_shop uuid, _phone text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_member(_shop);
  return (select customer_json(id) from customers where shop_id = _shop and phone_e164 = _phone);
end $$;

create function public.list_customers(_shop uuid, _query text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  _q text := lower(btrim(coalesce(_query, '')));
  _digits text := regexp_replace(coalesce(_query, ''), '\D', '', 'g');
begin
  perform assert_member(_shop);
  return (
    select coalesce(jsonb_agg(customer_json(c.id) order by c.balance desc, c.first_name), '[]')
    from (select id, balance, first_name from customers
           where shop_id = _shop and anonymized_at is null
             and (_q = '' or strpos(lower(first_name), _q) > 0
                  or (_digits <> '' and strpos(phone_e164, _digits) > 0))
           order by balance desc, first_name limit 200) c);
end $$;

create function public.list_activity(_shop uuid, _limit int default 40) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare _staff boolean := is_member(_shop);
begin
  if not is_platform_admin() then
    perform assert_member(_shop);
  end if;
  return (
    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc, x.id), '[]') from (
      select e.id, e.created_at, e.type, e.points,
             -- Platform support sees the movements, not who the customers are.
             case when _staff then e.note when e.type = 'redeem' then e.note end as note,
             case when _staff then c.first_name end as customer_name,
             case when _staff then src.first_name end as referred_name,
             coalesce(m.display_name, 'Ex integrante') as actor_name,
             exists (select 1 from point_events v where v.voids_event_id = e.id) as voided
        from point_events e
        join customers c on c.id = e.customer_id
        left join customers src on src.id = e.source_customer_id
        left join shop_members m on m.shop_id = e.shop_id and m.user_id = e.created_by
       where e.shop_id = _shop
       order by e.created_at desc, e.id
       limit least(greatest(_limit, 1), 100)) x);
end $$;

create function public.shop_config_json(_s public.shops) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', _s.slug, 'name', _s.name, 'tagline', _s.tagline, 'brand_color', _s.brand_color,
    'pts_per_visit', _s.pts_per_visit, 'pts_per_referral', _s.pts_per_referral,
    'pts_welcome', _s.pts_welcome, 'timezone', _s.timezone, 'status', _s.status);
$$;

create function public.get_panel(_slug text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _s shops;
  _role text;
begin
  select * into _s from shops where slug = _slug;
  select role into _role from shop_members where shop_id = _s.id and user_id = auth.uid();
  if _role is null and _s.id is not null and is_platform_admin() then
    _role := 'support';
    -- Every support session leaves a trace (once an hour, not on every reload).
    if not exists (select 1 from audit_log where shop_id = _s.id and actor = auth.uid()
                     and action = 'support.open' and at > now() - interval '1 hour') then
      insert into audit_log (shop_id, actor, action) values (_s.id, auth.uid(), 'support.open');
    end if;
  end if;
  if _role is null then
    raise exception 'NOT_MEMBER';                  -- same answer if the shop does not exist
  end if;
  return shop_config_json(_s) || jsonb_build_object(
    'id', _s.id, 'role', _role, 'visit_cooldown_minutes', _s.visit_cooldown_minutes,
    'platform_hold', _s.platform_hold, 'setup_completed', _s.setup_completed_at is not null,
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'description', description, 'cost', cost) order by cost, name), '[]')
      from rewards where shop_id = _s.id and active),
    'services', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'price', price) order by sort, name), '[]')
      from services where shop_id = _s.id and active));
end $$;

create function public.my_context() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'email', (select email from auth.users where id = auth.uid()),
    'is_admin', is_platform_admin(),
    'shops', (select coalesce(jsonb_agg(jsonb_build_object(
        'slug', s.slug, 'name', s.name, 'role', m.role, 'status', s.status) order by s.name), '[]')
      from shop_members m join shops s on s.id = m.shop_id
      where m.user_id = auth.uid() and s.status <> 'archived'));
$$;

-- --------------------------------------------------------- configuration

-- Security invoker on purpose: RLS and column grants apply to every statement.
create function public.save_settings(_shop uuid, _settings jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare
  _item jsonb;
  _i int := 0;
begin
  perform assert_manager(_shop);
  if jsonb_typeof(_settings -> 'rewards') is distinct from 'array'
     or jsonb_typeof(_settings -> 'services') is distinct from 'array' then
    raise exception 'INVALID_INPUT';               -- a missing list must not wipe the saved one
  end if;
  update shops set
    name = btrim(_settings ->> 'name'),
    tagline = nullif(btrim(_settings ->> 'tagline'), ''),
    brand_color = lower(_settings ->> 'brand_color'),
    pts_per_visit = (_settings ->> 'pts_per_visit')::int,
    pts_per_referral = (_settings ->> 'pts_per_referral')::int,
    pts_welcome = (_settings ->> 'pts_welcome')::int,
    visit_cooldown_minutes = (_settings ->> 'visit_cooldown_minutes')::int
  where id = _shop;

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
end $$;

create function public.complete_setup(_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  update shops set setup_completed_at = coalesce(setup_completed_at, now()) where id = _shop;
end $$;

create function public.set_shop_status(_shop uuid, _status text, _reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  _s shops;
  _admin boolean := is_platform_admin();
begin
  perform assert_manager(_shop);
  select * into _s from shops where id = _shop for update;
  if not found or _status not in ('active','paused','archived') then
    raise exception 'INVALID_INPUT';
  end if;
  if not _admin and (_status = 'archived' or _s.status = 'archived') then
    raise exception 'NOT_ADMIN';
  end if;
  if not _admin and _s.platform_hold then
    raise exception 'PLATFORM_HOLD';
  end if;
  if _admin and _status <> 'active' and nullif(btrim(_reason), '') is null then
    raise exception 'NOTE_REQUIRED';
  end if;
  update shops set status = _status, platform_hold = (_admin and _status <> 'active') where id = _shop;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'shop.status',
          jsonb_build_object('before', _s.status, 'after', _status, 'reason', left(btrim(_reason), 120)));
end $$;

-- ------------------------------------------------------------------ team

create function public.create_invite(_shop uuid, _email text, _role text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _mail text := lower(btrim(_email));
  _token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  _id uuid;
begin
  if _mail is null or _mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or char_length(_mail) > 254 then
    raise exception 'INVALID_EMAIL';
  end if;
  if _role is null or _role not in ('owner','barber') then raise exception 'INVALID_INPUT'; end if;
  perform 1 from shops where id = _shop for update;
  if exists (select 1 from shop_members m join auth.users u on u.id = m.user_id
             where m.shop_id = _shop and lower(u.email) = _mail) then
    raise exception 'ALREADY_MEMBER';
  end if;
  if (select count(*) from audit_log where shop_id = _shop and action = 'member.invite'
        and at > now() - interval '1 day') >= 10 then
    raise exception 'INVITE_LIMIT';
  end if;
  -- Inviting again reuses the open invitation and replaces its link.
  insert into shop_invites (shop_id, email, role, token_hash, created_by)
  values (_shop, _mail, _role, encode(sha256(convert_to(_token, 'UTF8')), 'hex'), auth.uid())
  on conflict (shop_id, email) where accepted_at is null do update
    set role = excluded.role, token_hash = excluded.token_hash, expires_at = excluded.expires_at
  returning id into _id;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'member.invite', jsonb_build_object('invite', _id, 'role', _role));
  return jsonb_build_object('id', _id, 'email', _mail, 'role', _role, 'token', _token);
end $$;

create function public.invite_member(_shop uuid, _email text, _role text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  return create_invite(_shop, _email, _role);
end $$;

create function public.cancel_invite(_shop uuid, _invite uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  delete from shop_invites where id = _invite and shop_id = _shop and accepted_at is null;
  if found then
    insert into audit_log (shop_id, actor, action, detail)
    values (_shop, auth.uid(), 'member.invite_cancel', jsonb_build_object('invite', _invite));
  end if;
end $$;

create function public.accept_invite(_token text, _display_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _inv shop_invites;
  _name text := nullif(btrim(_display_name), '');
begin
  if auth.uid() is null then raise exception 'NOT_MEMBER'; end if;
  select * into _inv from shop_invites
   where token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex') for update;
  if not found then raise exception 'INVITE_NOT_FOUND'; end if;
  if _inv.email <> (select lower(email) from auth.users where id = auth.uid()) then
    raise exception 'INVITE_EMAIL_MISMATCH';
  end if;
  if _inv.accepted_at is not null then raise exception 'INVITE_USED'; end if;
  if _inv.expires_at < now() then raise exception 'INVITE_EXPIRED'; end if;
  if _name is null or char_length(_name) > 40 or _name ~ '[<>[:cntrl:]]' then
    raise exception 'INVALID_NAME';
  end if;
  insert into shop_members (shop_id, user_id, role, display_name)
  values (_inv.shop_id, auth.uid(), _inv.role, _name)
  on conflict do nothing;
  update shop_invites set accepted_at = now() where id = _inv.id;
  insert into audit_log (shop_id, actor, action, detail)
  values (_inv.shop_id, auth.uid(), 'member.join', jsonb_build_object('role', _inv.role));
  return (select jsonb_build_object('slug', slug, 'name', name, 'role', _inv.role)
            from shops where id = _inv.shop_id);
end $$;

create function public.list_team(_shop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  return jsonb_build_object(
    'members', (select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', m.user_id, 'email', u.email, 'role', m.role, 'display_name', m.display_name,
        'is_me', m.user_id = auth.uid()) order by m.role desc, m.display_name), '[]')
      from shop_members m join auth.users u on u.id = m.user_id where m.shop_id = _shop),
    'invites', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'email', email, 'role', role, 'expires_at', expires_at,
        'expired', expires_at < now()) order by created_at), '[]')
      from shop_invites where shop_id = _shop and accepted_at is null));
end $$;

create function public.assert_not_last_owner(_shop uuid, _user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from shops where id = _shop for update;   -- two owners leaving at once
  if exists (select 1 from shop_members where shop_id = _shop and user_id = _user and role = 'owner')
     and (select count(*) from shop_members where shop_id = _shop and role = 'owner') = 1 then
    raise exception 'LAST_OWNER';
  end if;
end $$;

create function public.set_member_role(_shop uuid, _user uuid, _role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  if _role is null or _role not in ('owner','barber') then raise exception 'INVALID_INPUT'; end if;
  if _role = 'barber' then perform assert_not_last_owner(_shop, _user); end if;
  update shop_members set role = _role where shop_id = _shop and user_id = _user;
  if not found then raise exception 'INVALID_INPUT'; end if;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'member.role', jsonb_build_object('user', _user, 'role', _role));
end $$;

create function public.remove_member(_shop uuid, _user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  perform assert_not_last_owner(_shop, _user);
  delete from shop_members where shop_id = _shop and user_id = _user;
  if not found then raise exception 'INVALID_INPUT'; end if;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'member.remove', jsonb_build_object('user', _user));
end $$;

-- -------------------------------------------------------- platform admin

create function public.create_shop(_name text, _owner_email text, _slug text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _base text;
  _final text;
  _n int := 1;
  _id uuid;
begin
  perform assert_admin();
  if _name is null or char_length(btrim(_name)) not between 2 and 40 or _name ~ '[<>[:cntrl:]]' then
    raise exception 'INVALID_NAME';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('create_shop', 0));
  if nullif(btrim(_slug), '') is not null then
    _final := btrim(_slug);
    if _final !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(_final) not between 3 and 40
       or is_reserved_slug(_final) or exists (select 1 from shops where slug = _final) then
      raise exception 'SLUG_TAKEN';
    end if;
  else
    _base := slugify(_name);
    if is_reserved_slug(_base) or char_length(_base) < 3 then
      _base := trim(both '-' from 'barberia-' || left(_base, 24));
    end if;
    _final := _base;
    while exists (select 1 from shops where slug = _final) loop
      _n := _n + 1;
      _final := _base || '-' || _n;
    end loop;
  end if;

  insert into shops (slug, name, tagline) values (_final, btrim(_name), 'Club de clientes') returning id into _id;
  insert into rewards (shop_id, name, description, cost, sort) values
    (_id, '10% de descuento', 'En tu próximo corte', 50, 1),
    (_id, 'Corte gratis', null, 100, 2);
  insert into services (shop_id, name, price, sort) values
    (_id, 'Corte', 12000, 1), (_id, 'Corte + barba', 16000, 2), (_id, 'Barba', 8000, 3);
  insert into audit_log (shop_id, actor, action) values (_id, auth.uid(), 'shop.create');
  return jsonb_build_object('id', _id, 'slug', _final, 'invite', create_invite(_id, _owner_email, 'owner'));
end $$;

create function public.admin_list_shops() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'slug', s.slug, 'name', s.name, 'status', s.status, 'created_at', s.created_at,
      'setup_completed', s.setup_completed_at is not null,
      'owners', (select coalesce(jsonb_agg(u.email order by u.email), '[]') from shop_members m
                  join auth.users u on u.id = m.user_id where m.shop_id = s.id and m.role = 'owner'),
      'pending_owner', (select email from shop_invites where shop_id = s.id and role = 'owner'
                          and accepted_at is null order by created_at limit 1),
      'barbers', (select count(*) from shop_members where shop_id = s.id and role = 'barber'),
      'customers', (select count(*) from customers where shop_id = s.id and anonymized_at is null),
      'visits_7d',
        (select count(*) from point_events e where e.shop_id = s.id and e.type = 'visit'
            and e.created_at > now() - interval '7 days'
            and not exists (select 1 from point_events v where v.voids_event_id = e.id))
        + (select count(*) from operations where shop_id = s.id and kind = 'visit' and points = 0
            and created_at > now() - interval '7 days')
    ) order by s.created_at desc, s.name), '[]') from shops s);
end $$;

-- ---------------------------------------------------------------- public

create function public.get_public_shop(_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select shop_config_json(s) || jsonb_build_object(
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', name, 'description', description, 'cost', cost) order by cost, name), '[]')
      from rewards where shop_id = s.id and active),
    'services', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', name, 'price', price) order by sort, name), '[]')
      from services where shop_id = s.id and active))
  from shops s where s.slug = _slug and s.status <> 'archived';
$$;

-- Called only by the public-lookup function (service role), which normalizes the phone,
-- hashes IP and phone, and checks the human verification token.
create function public.public_lookup(
  _slug text, _phone text, _ip_hash text, _phone_hash text, _verified boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _s shops;
  _c customers;
  _ok boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(_ip_hash, 0));
  if (select count(*) from lookup_attempts where ip_hash = _ip_hash and at > now() - interval '1 minute') >= 5
     or (select count(*) from lookup_attempts where ip_hash = _ip_hash and at > now() - interval '1 hour') >= 20
     or (select count(*) from lookup_attempts where phone_hash = _phone_hash and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  -- Three failures in a row from the same origin ask for a human check.
  if not coalesce(_verified, false) and
     (select count(*) from lookup_attempts a where a.ip_hash = _ip_hash and not a.ok
         and a.at > now() - interval '1 hour'
         and a.id > coalesce((select max(id) from lookup_attempts where ip_hash = _ip_hash and ok), 0)) >= 3 then
    return jsonb_build_object('status', 'verify');
  end if;

  select * into _s from shops where slug = _slug and status <> 'archived';
  select * into _c from customers where shop_id = _s.id and phone_e164 = _phone;
  _ok := _c.id is not null;
  insert into lookup_attempts (ip_hash, shop_id, phone_hash, ok) values (_ip_hash, _s.id, _phone_hash, _ok);

  if not _ok then
    return jsonb_build_object('status', 'ok', 'found', false);
  end if;
  return jsonb_build_object(
    'status', 'ok', 'found', true, 'paused', _s.status = 'paused',
    'first_name', _c.first_name, 'points', _c.balance,
    'next_reward', (select jsonb_build_object('name', name, 'cost', cost) from rewards
                     where shop_id = _s.id and active and cost > _c.balance order by cost, name limit 1),
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', name, 'description', description, 'cost', cost) order by cost, name), '[]')
      from rewards where shop_id = _s.id and active),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object(
        'type', type, 'points', points, 'at', created_at,
        'reward', case when type = 'redeem' then note end) order by created_at desc, id), '[]')
      from (select * from point_events where customer_id = _c.id order by created_at desc, id limit 6) e));
end $$;

create function public.purge_lookup_attempts() returns int
language plpgsql security definer set search_path = public as $$
declare _n int;
begin
  delete from lookup_attempts where at < now() - interval '30 days';
  get diagnostics _n = row_count;
  return _n;
end $$;

-- ---------------------------------------------------------------- grants
-- Functions are executable by everyone by default: close all, then open one by one.

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.is_member(uuid, text[]), public.is_platform_admin(), public.assert_member(uuid, boolean),
  public.assert_manager(uuid),
  public.register_customer(uuid, text, text, boolean, uuid, text, boolean),
  public.add_visit(uuid, uuid, uuid, boolean, text),
  public.redeem_reward(uuid, uuid, uuid, uuid),
  public.adjust_points(uuid, uuid, int, text, uuid),
  public.void_event(uuid, text, uuid),
  public.anonymize_customer(uuid, uuid),
  public.find_customer(uuid, text), public.list_customers(uuid, text), public.list_activity(uuid, int),
  public.get_panel(text), public.my_context(),
  public.save_settings(uuid, jsonb), public.complete_setup(uuid), public.set_shop_status(uuid, text, text),
  public.invite_member(uuid, text, text), public.cancel_invite(uuid, uuid), public.accept_invite(text, text),
  public.list_team(uuid), public.set_member_role(uuid, uuid, text), public.remove_member(uuid, uuid),
  public.create_shop(text, text, text), public.admin_list_shops()
to authenticated;

grant execute on function public.get_public_shop(text) to anon, authenticated;
grant execute on function
  public.public_lookup(text, text, text, text, boolean), public.purge_lookup_attempts() to service_role;
