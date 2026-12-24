-- The agenda of several days in one call (docs/10, TUR-18). Only the range changes.
-- Dropped first: with one more argument, "create or replace" would leave two functions with the same name.

drop function public.get_agenda(uuid, date);

create function public.get_agenda(_shop uuid, _date date default null, _days int default 1) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  _tz text;
  _day date;
  _from timestamptz;
  _to timestamptz;
begin
  perform assert_member(_shop);
  -- Appointments go up to a year ahead; the rest is to look back.
  if _days is null or _days not between 1 and 800 then raise exception 'INVALID_INPUT'; end if;
  select timezone into _tz from shops where id = _shop;
  _day := coalesce(_date, (now() at time zone _tz)::date);
  _from := _day::timestamp at time zone _tz;
  _to := (_day + _days)::timestamp at time zone _tz;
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

revoke execute on function public.get_agenda(uuid, date, int) from public, anon, authenticated;
grant execute on function public.get_agenda(uuid, date, int) to authenticated;
