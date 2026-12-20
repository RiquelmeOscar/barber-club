-- Test helpers. Loaded first; every other file runs inside a rolled back transaction.
begin;
create extension if not exists pgtap;
create schema if not exists tests;

create or replace function tests.user_id(_name text) returns uuid
language sql stable security definer as $$ select id from auth.users where email = _name || '@example.test' $$;
create or replace function tests.shop_id(_slug text) returns uuid
language sql stable security definer as $$ select id from public.shops where slug = _slug $$;
create or replace function tests.customer(_last3 text, _slug text default 'barberia-a') returns uuid
language sql stable security definer as $$
  select id from public.customers where phone_e164 = '+549115555' || lpad(_last3, 4, '0') and shop_id = tests.shop_id(_slug) $$;

create or replace function tests.authenticate_as(_name text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', tests.user_id(_name), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create or replace function tests.clear_authentication() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end $$;

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;
commit;

begin;
select * from no_plan();
select pass('helpers loaded');
select * from finish();
rollback;
