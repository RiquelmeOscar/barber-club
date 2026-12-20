-- Barber Club: tables, constraints, ledger triggers and row level security.
-- See docs/02-arquitectura-y-datos.md. Business writes live in the next migration.

-- ---------------------------------------------------------------- tables

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  name text not null check (char_length(name) between 2 and 40 and name !~ '[<>[:cntrl:]]'),
  tagline text check (char_length(tagline) <= 30 and tagline !~ '[<>[:cntrl:]]'),
  brand_color text not null default '#c8312b' check (brand_color ~* '^#[0-9a-f]{6}$'),
  pts_per_visit int not null default 10 check (pts_per_visit between 0 and 1000),
  pts_per_referral int not null default 5 check (pts_per_referral between 0 and 1000),
  pts_welcome int not null default 0 check (pts_welcome between 0 and 1000),
  visit_cooldown_minutes int not null default 120 check (visit_cooldown_minutes between 0 and 1440),
  timezone text not null default 'America/Argentina/Buenos_Aires',
  status text not null default 'active' check (status in ('active','paused','archived')),
  -- True when the platform paused the shop: its owner cannot reactivate it.
  platform_hold boolean not null default false,
  setup_completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.shop_members (
  shop_id uuid not null references public.shops on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('owner','barber')),
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);
create index on public.shop_members (user_id);

create table public.shop_invites (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  role text not null check (role in ('owner','barber')),
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create unique index one_open_invite on public.shop_invites (shop_id, email) where accepted_at is null;

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  description text check (char_length(description) <= 80),
  cost int not null check (cost between 1 and 100000),
  active boolean not null default true,
  sort int not null default 0
);
create index on public.rewards (shop_id);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  price int not null check (price between 0 and 10000000),
  active boolean not null default true,
  sort int not null default 0
);
create index on public.services (shop_id);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  -- Null once anonymized. Argentine numbers are always stored as mobiles (+549…).
  phone_e164 text check (
    phone_e164 ~ '^\+[1-9][0-9]{7,14}$'
    and (phone_e164 !~ '^\+54' or phone_e164 ~ '^\+549[1-9][0-9]{9}$')),
  first_name text check (char_length(first_name) between 1 and 40),
  balance int not null default 0 check (balance >= 0),
  visits int not null default 0 check (visits >= 0),
  referred_by uuid references public.customers(id),
  consent_at timestamptz not null,
  consent_marketing boolean not null default false,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  last_visit_at timestamptz,
  anonymized_at timestamptz,
  unique (shop_id, phone_e164),
  check (referred_by is distinct from id)
);

create table public.point_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  customer_id uuid not null references public.customers,
  type text not null check (type in ('visit','referral','welcome','redeem','adjust','void')),
  points int not null check (points <> 0),
  reward_id uuid references public.rewards,
  source_customer_id uuid references public.customers,
  voids_event_id uuid unique references public.point_events(id),
  note text check (char_length(note) <= 120),
  idempotency_key text not null,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  unique (shop_id, idempotency_key)
);
create unique index one_referral_per_referred
  on public.point_events (shop_id, source_customer_id) where type = 'referral';
create index on public.point_events (shop_id, created_at desc);
create index on public.point_events (customer_id, created_at desc);

-- One row per accepted write. Makes retries safe even when the write leaves no
-- ledger entry (a visit in a shop that gives 0 points, a sign-up without welcome points).
-- Holds ids only, never names or phones.
create table public.operations (
  shop_id uuid not null references public.shops on delete cascade,
  key uuid not null,
  kind text not null check (kind in ('register','visit','redeem','adjust','void')),
  customer_id uuid not null references public.customers,
  points int not null default 0,
  result jsonb not null default '{}',
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  primary key (shop_id, key)
);
create index on public.operations (customer_id, created_at desc);

create table public.audit_log (
  id bigint generated always as identity primary key,
  shop_id uuid references public.shops on delete cascade,
  actor uuid references auth.users,
  action text not null,
  detail jsonb not null default '{}',
  at timestamptz not null default now()
);
create index on public.audit_log (shop_id, at desc);

create table public.lookup_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  shop_id uuid,
  phone_hash text,
  ok boolean not null,
  at timestamptz not null default now()
);
create index on public.lookup_attempts (ip_hash, at desc);
create index on public.lookup_attempts (phone_hash, at desc);

-- -------------------------------------------------------------- triggers

create function public.apply_event_to_customer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update customers
     set balance = balance + new.points,          -- CHECK rejects a negative balance
         visits = visits + case when new.type = 'visit' then 1 else 0 end,
         last_visit_at = case when new.type = 'visit' then new.created_at else last_visit_at end
   where id = new.customer_id and shop_id = new.shop_id;
  if not found then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;
  return new;
end $$;
create trigger trg_apply_event after insert on public.point_events
for each row execute function public.apply_event_to_customer();

create function public.reject_change() returns trigger
language plpgsql set search_path = public as $$
begin
  raise exception 'IMMUTABLE';
end $$;
create trigger trg_events_immutable before update or delete on public.point_events
for each row execute function public.reject_change();
create trigger trg_audit_immutable before update or delete on public.audit_log
for each row execute function public.reject_change();

create function public.enforce_list_limits() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'rewards' then
    if (select count(*) from rewards where shop_id = new.shop_id and active) > 20 then
      raise exception 'TOO_MANY_REWARDS';
    end if;
  elsif (select count(*) from services where shop_id = new.shop_id and active) > 30 then
    raise exception 'TOO_MANY_SERVICES';
  end if;
  return new;
end $$;
create trigger trg_rewards_limit after insert or update on public.rewards
for each row execute function public.enforce_list_limits();
create trigger trg_services_limit after insert or update on public.services
for each row execute function public.enforce_list_limits();

-- Configuration changes are audited here so that no write path can skip it.
create function public.audit_config_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  _old jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  _new jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  _before jsonb;
  _after jsonb;
  _row jsonb := case when tg_op = 'DELETE' then _old else _new end;
begin
  if auth.uid() is null then
    return null;                                   -- migrations and seed
  end if;
  select coalesce(jsonb_object_agg(k, _old -> k) filter (where _old ? k), '{}'),
         coalesce(jsonb_object_agg(k, _new -> k) filter (where _new ? k), '{}')
    into _before, _after
    from (select jsonb_object_keys(_old || _new) k) keys
   where (_old -> k) is distinct from (_new -> k)
     and k not in ('sort', 'setup_completed_at', 'platform_hold', 'status', 'shop_id', 'created_at');
  if _before = '{}' and _after = '{}' then
    return null;
  end if;
  insert into audit_log (shop_id, actor, action, detail)
  values (
    case when tg_table_name = 'shops' then (_row ->> 'id')::uuid else (_row ->> 'shop_id')::uuid end,
    auth.uid(),
    tg_table_name || '.' || lower(tg_op),
    jsonb_build_object('id', _row -> 'id', 'before', _before, 'after', _after));
  return null;
end $$;
create trigger trg_audit_shops after update on public.shops
for each row execute function public.audit_config_change();
create trigger trg_audit_rewards after insert or update or delete on public.rewards
for each row execute function public.audit_config_change();
create trigger trg_audit_services after insert or update or delete on public.services
for each row execute function public.audit_config_change();

-- ------------------------------------------------------------------- RLS

create function public.is_member(_shop uuid, _roles text[] default array['owner','barber'])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shop_members
                 where shop_id = _shop and user_id = auth.uid() and role = any(_roles));
$$;

create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where user_id = auth.uid());
$$;

alter table public.shops enable row level security;
alter table public.platform_admins enable row level security;
alter table public.shop_members enable row level security;
alter table public.shop_invites enable row level security;
alter table public.rewards enable row level security;
alter table public.services enable row level security;
alter table public.customers enable row level security;
alter table public.point_events enable row level security;
alter table public.operations enable row level security;
alter table public.audit_log enable row level security;
alter table public.lookup_attempts enable row level security;

-- Supabase grants everything on public tables by default: start from nothing.
revoke all on all tables in schema public from public, anon, authenticated;

grant select on public.shops, public.shop_members, public.rewards, public.services,
  public.customers, public.point_events, public.audit_log to authenticated;
grant update (name, tagline, brand_color, pts_per_visit, pts_per_referral, pts_welcome,
  visit_cooldown_minutes, timezone) on public.shops to authenticated;
grant insert, update on public.rewards to authenticated;
grant insert, update, delete on public.services to authenticated;
-- The token hash is not readable, not even by owners.
grant select (id, shop_id, email, role, expires_at, accepted_at, created_by, created_at)
  on public.shop_invites to authenticated;

create policy shops_read on public.shops for select to authenticated
  using (is_member(id) or is_platform_admin());
create policy shops_update on public.shops for update to authenticated
  using (is_member(id, '{owner}') or is_platform_admin())
  with check (is_member(id, '{owner}') or is_platform_admin());

create policy members_read on public.shop_members for select to authenticated
  using (is_member(shop_id) or is_platform_admin());
create policy invites_read on public.shop_invites for select to authenticated
  using (is_member(shop_id, '{owner}') or is_platform_admin());

create policy rewards_read on public.rewards for select to authenticated
  using (is_member(shop_id) or is_platform_admin());
create policy rewards_insert on public.rewards for insert to authenticated
  with check (is_member(shop_id, '{owner}') or is_platform_admin());
create policy rewards_update on public.rewards for update to authenticated
  using (is_member(shop_id, '{owner}') or is_platform_admin())
  with check (is_member(shop_id, '{owner}') or is_platform_admin());

create policy services_read on public.services for select to authenticated
  using (is_member(shop_id) or is_platform_admin());
create policy services_insert on public.services for insert to authenticated
  with check (is_member(shop_id, '{owner}') or is_platform_admin());
create policy services_update on public.services for update to authenticated
  using (is_member(shop_id, '{owner}') or is_platform_admin())
  with check (is_member(shop_id, '{owner}') or is_platform_admin());
create policy services_delete on public.services for delete to authenticated
  using (is_member(shop_id, '{owner}') or is_platform_admin());

-- Customer data is for the shop team only, never for platform admins.
create policy customers_read on public.customers for select to authenticated
  using (is_member(shop_id));
create policy events_read on public.point_events for select to authenticated
  using (is_member(shop_id));
create policy audit_read on public.audit_log for select to authenticated
  using (is_member(shop_id, '{owner}') or is_platform_admin());
-- platform_admins, operations and lookup_attempts have no policy: functions only.
