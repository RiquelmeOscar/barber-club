-- Appointments (docs/10): one agenda per barber. Customers ask, the owner answers.
-- Every write to the agenda takes lock_agenda() first. Lock order: attempt key, agenda, customer, appointment.

-- ---------------------------------------------------------------- tables

alter table public.services add column duration_minutes int not null default 30
  check (duration_minutes between 5 and 240 and duration_minutes % 5 = 0);

-- Weekly hours, in the local time of the shop. Whoever has none is not offered to customers.
create table public.staff_hours (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  user_id uuid not null,
  weekday int not null check (weekday between 0 and 6),   -- 0 is Sunday
  opens time not null check (extract(minute from opens)::int % 5 = 0 and extract(second from opens) = 0),
  closes time not null check (extract(minute from closes)::int % 5 = 0 and extract(second from closes) = 0),
  check (closes > opens),
  foreign key (shop_id, user_id) references public.shop_members on delete cascade
);
create index on public.staff_hours (shop_id, user_id, weekday);

-- No reason is stored: it would end up holding personal data.
create table public.agenda_blocks (
  id uuid primary key,                                    -- the attempt key: retries do not repeat it
  shop_id uuid not null references public.shops on delete cascade,
  user_id uuid,                                           -- null: the whole shop
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (shop_id, user_id) references public.shop_members on delete cascade
);
create index on public.agenda_blocks (shop_id, starts_at);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  customer_id uuid not null references public.customers,
  staff_id uuid not null references auth.users,           -- not shop_members: it outlives their membership
  service_id uuid references public.services on delete set null,
  -- Copied: saving prices deletes the services that were removed.
  service_name text not null,
  price int not null,
  duration_minutes int not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null check (status in ('pending','confirmed','rejected','cancelled')),
  expires_at timestamptz,
  source text not null check (source in ('customer','staff')),
  -- Hash of the key only the device that asked knows.
  request_hash text,
  created_by uuid references auth.users,
  decided_by uuid references auth.users,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (status <> 'pending' or expires_at is not null),
  unique (shop_id, request_hash)
);
create index on public.appointments (shop_id, staff_id, starts_at);
create index on public.appointments (customer_id, starts_at);

create table public.booking_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  shop_id uuid,
  phone_hash text,
  ok boolean not null,
  at timestamptz not null default now()
);
create index on public.booking_attempts (ip_hash, at desc);
create index on public.booking_attempts (phone_hash, at desc);

alter table public.staff_hours enable row level security;
alter table public.agenda_blocks enable row level security;
alter table public.appointments enable row level security;
alter table public.booking_attempts enable row level security;
-- No policies and no privileges: functions only.
revoke all on public.staff_hours, public.agenda_blocks, public.appointments, public.booking_attempts
  from public, anon, authenticated;

alter table public.operations drop constraint operations_kind_check;
alter table public.operations add constraint operations_kind_check check (kind in
  ('register','visit','redeem','adjust','void','appt_create','appt_decide','appt_cancel'));

-- --------------------------------------------------------------- helpers

create function public.lock_agenda(_shop uuid) returns void
language sql security definer set search_path = public as $$
  select pg_advisory_xact_lock(hashtextextended('agenda:' || _shop::text, 0));
$$;

create function public.appointment_state(_a public.appointments) returns text
language sql stable set search_path = public as $$
  select case when _a.status = 'pending' and _a.expires_at <= now() then 'expired' else _a.status end;
$$;

-- What takes time: confirmed appointments, requests still waiting and blocks.
create function public.agenda_busy(_shop uuid, _staff uuid, _from timestamptz, _to timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from appointments a
                  where a.shop_id = _shop and a.staff_id = _staff and a.starts_at < _to and a.ends_at > _from
                    and appointment_state(a) in ('pending','confirmed'))
      or exists (select 1 from agenda_blocks b
                  where b.shop_id = _shop and (b.user_id is null or b.user_id = _staff)
                    and b.starts_at < _to and b.ends_at > _from);
$$;

create function public.within_hours(_s public.shops, _staff uuid, _starts timestamp, _minutes int) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff_hours h
                  where h.shop_id = _s.id and h.user_id = _staff and h.weekday = extract(dow from _starts)
                    and _starts::date + h.opens <= _starts
                    and _starts::date + h.closes >= _starts + make_interval(mins => _minutes));
$$;

-- The only source of free times, for showing them and for checking a request.
-- Every 30 minutes from opening, from one hour ahead up to 30 days.
create function public.free_slots(_s public.shops, _staff uuid, _minutes int, _from date, _days int)
returns table (staff_id uuid, starts_local timestamp)
language sql stable security definer set search_path = public as $$
  select h.user_id, l.at
    from generate_series(0, _days - 1) n
    join staff_hours h on h.shop_id = _s.id and h.weekday = extract(dow from _from + n)
     and (_staff is null or h.user_id = _staff)
   cross join lateral generate_series(_from + n + h.opens, _from + n + h.closes - make_interval(mins => _minutes),
                                      interval '30 minutes') l(at)
   where l.at at time zone _s.timezone between now() + interval '1 hour' and now() + interval '30 days'
     and not agenda_busy(_s.id, h.user_id, l.at at time zone _s.timezone,
                         (l.at at time zone _s.timezone) + make_interval(mins => _minutes));
$$;

-- The name people see. Never the email.
create function public.staff_names(_shop uuid) returns table (user_id uuid, name text)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(m.display_name, 'Barbero' || case when m.n > 1 then ' ' || m.n else '' end)
    from (select user_id, display_name,
                 row_number() over (partition by display_name is null order by created_at, user_id) n
            from shop_members where shop_id = _shop) m;
$$;

-- For the customer who asked: nothing about who they are.
create function public.appointment_json(_a public.appointments) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('state', appointment_state(_a), 'starts_at', _a.starts_at, 'service', _a.service_name,
    'staff', (select n.name from staff_names(_a.shop_id) n where n.user_id = _a.staff_id));
$$;

-- For the team.
create function public.agenda_json(_a public.appointments) returns jsonb
language sql stable security definer set search_path = public as $$
  select appointment_json(_a) || jsonb_build_object(
    'id', _a.id, 'ends_at', _a.ends_at, 'over', _a.ends_at <= now(), 'staff_id', _a.staff_id, 'price', _a.price,
    'customer', (select jsonb_build_object('first_name', first_name, 'phone', phone_e164)
                   from customers where id = _a.customer_id));
$$;

-- ---------------------------------------------------------------- public

-- Dates and times come and go in the local time of the shop, whatever the clock of the phone says.
create function public.get_availability(
  _slug text, _service uuid, _staff uuid default null, _from date default null, _days int default 31) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  _s shops;
  _minutes int;
  _today date;
begin
  select * into _s from shops where slug = _slug and status <> 'archived';
  select duration_minutes into _minutes from services where id = _service and shop_id = _s.id and active;
  if _s.status is distinct from 'active' or _minutes is null then
    return jsonb_build_object('days', '[]'::jsonb);
  end if;
  _today := (now() at time zone _s.timezone)::date;
  return jsonb_build_object('days', (
    select coalesce(jsonb_agg(jsonb_build_object('date', d.day, 'times', d.times) order by d.day), '[]')
      from (select x.at::date as day, jsonb_agg(to_char(x.at, 'HH24:MI') order by x.at) as times
              from (select distinct starts_local as at
                      from free_slots(_s, _staff, _minutes, greatest(coalesce(_from, _today), _today),
                                      least(greatest(_days, 1), 31))) x
             group by 1) d));
end $$;

create function public.get_appointment_status(_slug text, _key uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select appointment_json(a) from appointments a join shops s on s.id = a.shop_id
   where s.slug = _slug and s.status <> 'archived'
     and a.request_hash = encode(sha256(convert_to(_key::text, 'UTF8')), 'hex');
$$;

-- Called only by the server, like public_lookup. Expected rejections are answers, not exceptions:
-- an exception would undo the record of the attempt and the limits would never count.
create function public.public_request_appointment(
  _slug text, _phone text, _service uuid, _staff uuid, _starts timestamp, _key uuid,
  _ip_hash text, _phone_hash text, _verified boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _s shops;
  _c customers;
  _v services;
  _a appointments;
  _hash text := encode(sha256(convert_to(_key::text, 'UTF8')), 'hex');
  _who uuid;
  _at timestamptz;
begin
  if _key is null or _starts is null then return jsonb_build_object('status', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtextextended(_ip_hash, 0));
  select * into _s from shops where slug = _slug and status <> 'archived';
  _at := _starts at time zone _s.timezone;

  -- A retry is answered before the limits, so a bad connection does not use them up.
  select * into _a from appointments where shop_id = _s.id and request_hash = _hash;
  if found then
    if _a.starts_at = _at and _a.service_id = _service
       and exists (select 1 from customers where id = _a.customer_id and phone_e164 = _phone) then
      return jsonb_build_object('status', 'ok', 'appointment', appointment_json(_a));
    end if;
    return jsonb_build_object('status', 'invalid');
  end if;

  if (select count(*) from booking_attempts where ip_hash = _ip_hash and at > now() - interval '1 hour') >= 10
     or (select count(*) from booking_attempts where phone_hash = _phone_hash and at > now() - interval '1 hour') >= 5 then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  if not coalesce(_verified, false) and
     (select count(*) from booking_attempts a where a.ip_hash = _ip_hash and not a.ok
         and a.at > now() - interval '1 hour'
         and a.id > coalesce((select max(id) from booking_attempts where ip_hash = _ip_hash and ok), 0)) >= 3 then
    return jsonb_build_object('status', 'verify');
  end if;

  if _s.id is not null then perform lock_agenda(_s.id); end if;
  select * into _c from customers where shop_id = _s.id and phone_e164 = _phone for update;
  insert into booking_attempts (ip_hash, shop_id, phone_hash, ok) values (_ip_hash, _s.id, _phone_hash, _c.id is not null);
  if _c.id is null then
    insert into lookup_attempts (ip_hash, shop_id, phone_hash, ok) values (_ip_hash, _s.id, _phone_hash, false);
    return jsonb_build_object('status', 'not_registered');
  end if;
  if _s.status <> 'active' then return jsonb_build_object('status', 'paused'); end if;

  select * into _v from services where id = _service and shop_id = _s.id and active;
  if _v.id is null then return jsonb_build_object('status', 'invalid'); end if;
  if (select count(*) from appointments a where a.customer_id = _c.id and a.source = 'customer'
         and a.ends_at > now() and appointment_state(a) in ('pending','confirmed')) >= 2 then
    return jsonb_build_object('status', 'limit');
  end if;

  -- Anyone: the one with fewer appointments that day, then by name.
  select f.staff_id into _who
    from free_slots(_s, _staff, _v.duration_minutes, _starts::date, 1) f
    join staff_names(_s.id) m on m.user_id = f.staff_id
   where f.starts_local = _starts
   order by (select count(*) from appointments a
              where a.shop_id = _s.id and a.staff_id = f.staff_id
                and (a.starts_at at time zone _s.timezone)::date = _starts::date
                and appointment_state(a) in ('pending','confirmed')), m.name
   limit 1;
  if _who is null then return jsonb_build_object('status', 'slot_taken'); end if;

  insert into appointments (shop_id, customer_id, staff_id, service_id, service_name, price, duration_minutes,
                            starts_at, ends_at, status, expires_at, source, request_hash)
  values (_s.id, _c.id, _who, _v.id, _v.name, _v.price, _v.duration_minutes,
          _at, _at + make_interval(mins => _v.duration_minutes), 'pending',
          least(now() + interval '24 hours', _at), 'customer', _hash)
  returning * into _a;
  return jsonb_build_object('status', 'ok', 'appointment', appointment_json(_a));
end $$;

-- ------------------------------------------------------------------ team

create function public.get_agenda(_shop uuid, _date date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  _tz text;
  _day date;
  _from timestamptz;
  _to timestamptz;
begin
  perform assert_member(_shop);
  select timezone into _tz from shops where id = _shop;
  _day := coalesce(_date, (now() at time zone _tz)::date);
  _from := _day::timestamp at time zone _tz;
  _to := (_day + 1)::timestamp at time zone _tz;
  return jsonb_build_object(
    'date', _day, 'today', (now() at time zone _tz)::date, 'me', auth.uid(),
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('id', n.user_id, 'name', n.name,
        'has_hours', exists (select 1 from staff_hours h where h.shop_id = _shop and h.user_id = n.user_id)) order by n.name), '[]')
      from staff_names(_shop) n),
    'appointments', (select coalesce(jsonb_agg(agenda_json(a) order by a.starts_at, a.id), '[]') from appointments a
      where a.shop_id = _shop and a.starts_at >= _from and a.starts_at < _to
        and appointment_state(a) in ('pending','confirmed')),
    'blocks', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'staff_id', b.user_id,
        'starts_at', b.starts_at, 'ends_at', b.ends_at) order by b.starts_at, b.id), '[]') from agenda_blocks b
      where b.shop_id = _shop and b.starts_at < _to and b.ends_at > _from),
    'pending', (select coalesce(jsonb_agg(agenda_json(a) order by a.starts_at, a.id), '[]') from appointments a
      where a.shop_id = _shop and a.status = 'pending' and appointment_state(a) = 'pending'),
    -- Of people who left the team: to cancel and book again with someone else.
    'orphans', (select coalesce(jsonb_agg(agenda_json(a) order by a.starts_at, a.id), '[]') from appointments a
      where a.shop_id = _shop and a.ends_at > now() and a.status = 'confirmed'
        and not exists (select 1 from shop_members m where m.shop_id = _shop and m.user_id = a.staff_id)));
end $$;

create function public.create_appointment(
  _shop uuid, _customer uuid, _service uuid, _staff uuid, _starts timestamp, _key uuid,
  _outside_hours boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _prev jsonb;
  _s shops;
  _v services;
  _at timestamptz;
  _id uuid;
begin
  perform assert_member(_shop, true);
  _prev := replay(_shop, _key, 'appt_create', _customer);
  if _prev is not null then
    if (_prev ->> 'starts')::timestamp is distinct from _starts or (_prev ->> 'staff')::uuid is distinct from _staff then
      raise exception 'INVALID_INPUT';
    end if;
    return _prev;
  end if;
  _s := active_shop(_shop);
  perform lock_agenda(_shop);
  perform lock_customer(_shop, _customer);
  select * into _v from services where id = _service and shop_id = _shop and active;
  if _v.id is null or _starts is null or extract(minute from _starts)::int % 5 <> 0 or extract(second from _starts) <> 0
     or _starts > (now() at time zone _s.timezone) + interval '1 year' then
    raise exception 'INVALID_INPUT';
  end if;
  if not exists (select 1 from shop_members where shop_id = _shop and user_id = _staff) then
    raise exception 'STAFF_UNAVAILABLE';
  end if;
  _at := _starts at time zone _s.timezone;
  if _at < now() then raise exception 'PAST_TIME'; end if;
  if agenda_busy(_shop, _staff, _at, _at + make_interval(mins => _v.duration_minutes)) then
    raise exception 'SLOT_TAKEN';
  end if;
  if not coalesce(_outside_hours, false) and not within_hours(_s, _staff, _starts, _v.duration_minutes) then
    raise exception 'OUTSIDE_HOURS';
  end if;
  insert into appointments (shop_id, customer_id, staff_id, service_id, service_name, price, duration_minutes,
                            starts_at, ends_at, status, source, created_by)
  values (_shop, _customer, _staff, _v.id, _v.name, _v.price, _v.duration_minutes,
          _at, _at + make_interval(mins => _v.duration_minutes), 'confirmed', 'staff', auth.uid())
  returning id into _id;
  return record_op(_shop, _key, 'appt_create', _customer, 0,
                   jsonb_build_object('appointment', _id, 'starts', _starts, 'staff', _staff));
end $$;

create function public.decide_appointment(_shop uuid, _appointment uuid, _accept boolean, _key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _prev jsonb;
  _a appointments;
begin
  perform assert_member(_shop, true);
  _prev := replay(_shop, _key, 'appt_decide');
  if _prev is not null then
    if (_prev ->> 'appointment')::uuid is distinct from _appointment or (_prev ->> 'accepted')::boolean is distinct from _accept then
      raise exception 'INVALID_INPUT';
    end if;
    return _prev;
  end if;
  if _accept is null then raise exception 'INVALID_INPUT'; end if;
  if _accept then perform active_shop(_shop); end if;      -- a paused shop can still say no
  perform lock_agenda(_shop);
  select * into _a from appointments where id = _appointment and shop_id = _shop for update;
  if not found or appointment_state(_a) <> 'pending' then raise exception 'APPOINTMENT_CLOSED'; end if;
  -- The time is still held by the request itself: nothing else to check but the barber.
  if _accept and not exists (select 1 from shop_members where shop_id = _shop and user_id = _a.staff_id) then
    raise exception 'STAFF_UNAVAILABLE';
  end if;
  update appointments set status = case when _accept then 'confirmed' else 'rejected' end,
         decided_by = auth.uid(), decided_at = now() where id = _a.id;
  return record_op(_shop, _key, 'appt_decide', _a.customer_id, 0,
                   jsonb_build_object('appointment', _a.id, 'accepted', _accept));
end $$;

create function public.cancel_appointment(_shop uuid, _appointment uuid, _key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _prev jsonb;
  _a appointments;
begin
  perform assert_member(_shop, true);
  _prev := replay(_shop, _key, 'appt_cancel');
  if _prev is not null then
    if (_prev ->> 'appointment')::uuid is distinct from _appointment then raise exception 'INVALID_INPUT'; end if;
    return _prev;
  end if;
  perform lock_agenda(_shop);
  select * into _a from appointments where id = _appointment and shop_id = _shop for update;
  if not found or _a.status <> 'confirmed' or _a.ends_at <= now() then raise exception 'APPOINTMENT_CLOSED'; end if;
  update appointments set status = 'cancelled', decided_by = auth.uid(), decided_at = now() where id = _a.id;
  return record_op(_shop, _key, 'appt_cancel', _a.customer_id, 0, jsonb_build_object('appointment', _a.id));
end $$;

create function public.create_block(_shop uuid, _staff uuid, _starts timestamp, _ends timestamp, _key uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  _tz text;
  _from timestamptz;
  _to timestamptz;
begin
  perform assert_member(_shop, true);
  select timezone into _tz from shops where id = _shop;
  _from := _starts at time zone _tz;
  _to := _ends at time zone _tz;
  if _key is null or _from is null or _to is null or _to <= _from or _to <= now() or _to > _from + interval '60 days' then
    raise exception 'INVALID_INPUT';
  end if;
  if _staff is not null and not exists (select 1 from shop_members where shop_id = _shop and user_id = _staff) then
    raise exception 'STAFF_UNAVAILABLE';
  end if;
  perform lock_agenda(_shop);
  insert into agenda_blocks (id, shop_id, user_id, starts_at, ends_at, created_by)
  values (_key, _shop, _staff, _from, _to, auth.uid()) on conflict (id) do nothing;
  if not exists (select 1 from agenda_blocks where id = _key and shop_id = _shop
                    and user_id is not distinct from _staff and starts_at = _from and ends_at = _to) then
    raise exception 'INVALID_INPUT';               -- key reused for something else
  end if;
  -- Appointments already there stay: the owner decides what to do with them.
  return jsonb_build_object('id', _key, 'appointments', (select count(*) from appointments a
    where a.shop_id = _shop and (_staff is null or a.staff_id = _staff) and a.starts_at < _to and a.ends_at > _from
      and appointment_state(a) in ('pending','confirmed')));
end $$;

create function public.delete_block(_shop uuid, _block uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_member(_shop, true);
  perform lock_agenda(_shop);
  delete from agenda_blocks where id = _block and shop_id = _shop;
end $$;

create function public.get_hours(_shop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', n.user_id, 'name', n.name,
      'hours', (select coalesce(jsonb_agg(jsonb_build_object('weekday', h.weekday,
          'opens', to_char(h.opens, 'HH24:MI'), 'closes', to_char(h.closes, 'HH24:MI')) order by h.weekday, h.opens), '[]')
        from staff_hours h where h.shop_id = _shop and h.user_id = n.user_id)) order by n.name), '[]')
    from staff_names(_shop) n);
end $$;

-- Replaces the whole week of one person, so saving twice gives the same.
create function public.save_hours(_shop uuid, _user uuid, _hours jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_manager(_shop);
  if jsonb_typeof(_hours) is distinct from 'array' then raise exception 'INVALID_INPUT'; end if;
  if not exists (select 1 from shop_members where shop_id = _shop and user_id = _user) then
    raise exception 'STAFF_UNAVAILABLE';
  end if;
  perform lock_agenda(_shop);
  delete from staff_hours where shop_id = _shop and user_id = _user;
  insert into staff_hours (shop_id, user_id, weekday, opens, closes)
  select _shop, _user, (h ->> 'weekday')::int, (h ->> 'opens')::time, (h ->> 'closes')::time
    from jsonb_array_elements(_hours) h;
  if exists (select 1 from staff_hours where shop_id = _shop and user_id = _user group by weekday having count(*) > 3)
     or exists (select 1 from staff_hours a join staff_hours b on b.shop_id = a.shop_id and b.user_id = a.user_id
                   and b.weekday = a.weekday and b.id <> a.id and a.opens < b.closes and b.opens < a.closes
                 where a.shop_id = _shop and a.user_id = _user) then
    raise exception 'INVALID_INPUT';
  end if;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'hours.update', jsonb_build_object('user', _user));
end $$;

-- ---------------------------------------- changes to existing functions
-- Same signatures: create or replace keeps their grants.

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
        insert into services (shop_id, name, price, duration_minutes, sort)
        values (_shop, btrim(_item ->> 'name'), (_item ->> 'price')::int, coalesce((_item ->> 'duration_minutes')::int, 30), _i);
      else
        update services set name = btrim(_item ->> 'name'), price = (_item ->> 'price')::int, sort = _i,
               duration_minutes = coalesce((_item ->> 'duration_minutes')::int, duration_minutes)
         where id = (_item ->> 'id')::uuid and shop_id = _shop;
        if not found then raise exception 'INVALID_INPUT'; end if;
      end if;
    end loop;
  end if;
end $$;

create or replace function public.get_panel(_slug text) returns jsonb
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
    'platform_hold', _s.platform_hold,
    'pending_appointments', case when _role = 'owner' then (select count(*) from appointments a
      where a.shop_id = _s.id and a.status = 'pending' and appointment_state(a) = 'pending') end,
    'setup_completed', _s.setup_completed_at is not null,
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'description', description, 'cost', cost) order by cost, name), '[]')
      from rewards where shop_id = _s.id and active),
    'services', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'price', price, 'duration_minutes', duration_minutes) order by sort, name), '[]')
      from services where shop_id = _s.id and active));
end $$;

create or replace function public.get_public_shop(_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select shop_config_json(s) || jsonb_build_object(
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', name, 'description', description, 'cost', cost) order by cost, name), '[]')
      from rewards where shop_id = s.id and active),
    'services', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'price', price, 'duration_minutes', duration_minutes) order by sort, name), '[]')
      from services where shop_id = s.id and active),
    -- Who takes appointments: a name to choose from, nothing else.
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('id', n.user_id, 'name', n.name) order by n.name), '[]')
      from staff_names(s.id) n
      where exists (select 1 from staff_hours h where h.shop_id = s.id and h.user_id = n.user_id)))
  from shops s where s.slug = _slug and s.status <> 'archived';
$$;

create or replace function public.anonymize_customer(_shop uuid, _customer uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_member(_shop, true);
  perform lock_agenda(_shop);
  perform lock_customer(_shop, _customer);
  update appointments set status = 'cancelled', decided_by = auth.uid(), decided_at = now()
   where customer_id = _customer and status in ('pending','confirmed') and ends_at > now();
  update customers
     set first_name = null, phone_e164 = null, consent_marketing = false, anonymized_at = now()
   where id = _customer;
  insert into audit_log (shop_id, actor, action, detail)
  values (_shop, auth.uid(), 'customer.anonymize', jsonb_build_object('customer', _customer));
end $$;

create or replace function public.purge_lookup_attempts() returns int
language plpgsql security definer set search_path = public as $$
declare _n int;
begin
  delete from lookup_attempts where at < now() - interval '30 days';
  get diagnostics _n = row_count;
  delete from booking_attempts where at < now() - interval '30 days';
  return _n;
end $$;

-- ---------------------------------------------------------------- grants
-- The general revoke of the second migration only covered the functions that existed then.

revoke execute on function
  public.lock_agenda(uuid), public.appointment_state(public.appointments),
  public.agenda_busy(uuid, uuid, timestamptz, timestamptz), public.within_hours(public.shops, uuid, timestamp, int),
  public.free_slots(public.shops, uuid, int, date, int), public.staff_names(uuid),
  public.appointment_json(public.appointments), public.agenda_json(public.appointments),
  public.get_availability(text, uuid, uuid, date, int), public.get_appointment_status(text, uuid),
  public.public_request_appointment(text, text, uuid, uuid, timestamp, uuid, text, text, boolean),
  public.get_agenda(uuid, date), public.create_appointment(uuid, uuid, uuid, uuid, timestamp, uuid, boolean),
  public.decide_appointment(uuid, uuid, boolean, uuid), public.cancel_appointment(uuid, uuid, uuid),
  public.create_block(uuid, uuid, timestamp, timestamp, uuid), public.delete_block(uuid, uuid),
  public.get_hours(uuid), public.save_hours(uuid, uuid, jsonb)
from public, anon, authenticated;

grant execute on function
  public.get_availability(text, uuid, uuid, date, int), public.get_appointment_status(text, uuid)
to anon, authenticated;
grant execute on function
  public.get_agenda(uuid, date), public.create_appointment(uuid, uuid, uuid, uuid, timestamp, uuid, boolean),
  public.decide_appointment(uuid, uuid, boolean, uuid), public.cancel_appointment(uuid, uuid, uuid),
  public.create_block(uuid, uuid, timestamp, timestamp, uuid), public.delete_block(uuid, uuid),
  public.get_hours(uuid), public.save_hours(uuid, uuid, jsonb)
to authenticated;
grant execute on function
  public.public_request_appointment(text, text, uuid, uuid, timestamp, uuid, text, text, boolean)
to service_role;
