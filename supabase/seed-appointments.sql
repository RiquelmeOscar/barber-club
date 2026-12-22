-- Local test data only (docs/10): hours and two appointments for barberia-a.
-- Apart from seed.sql so it also reaches databases that already had it. Those may have been used:
-- it starts from the rows that exist and does nothing if somebody already loaded hours.
do $$
declare
  _shop uuid := (select id from public.shops where slug = 'barberia-a');
  _day date := (now() at time zone 'America/Argentina/Buenos_Aires')::date + 1;
begin
  if _shop is null or exists (select 1 from public.staff_hours where shop_id = _shop) then
    return;
  end if;
  if extract(dow from _day) = 0 then _day := _day + 1; end if;

  update public.services set duration_minutes = 45 where shop_id = _shop and name = 'Corte + barba';
  update public.services set duration_minutes = 20 where shop_id = _shop and name = 'Barba';

  insert into public.staff_hours (shop_id, user_id, weekday, opens, closes)
  select m.shop_id, m.user_id, d, h.opens::time, h.closes::time
    from public.shop_members m
    join auth.users u on u.id = m.user_id
    join (values ('barber-a@example.test', '10:00', '13:00'), ('barber-a@example.test', '15:00', '20:00'),
                 ('owner-a@example.test', '14:00', '19:00')) h(email, opens, closes) on h.email = u.email
   cross join generate_series(1, 6) d
   where m.shop_id = _shop;

  insert into public.appointments (shop_id, customer_id, staff_id, service_id, service_name, price, duration_minutes,
                                   starts_at, ends_at, status, expires_at, source)
  select _shop, c.id, m.user_id, s.id, s.name, s.price, s.duration_minutes, x.at,
         x.at + make_interval(mins => s.duration_minutes), e.status,
         case when e.status = 'pending' then x.at end, e.source
    from (values ('+5491155550101', 'pending', 'customer', '16:00'), ('+5491155550102', 'confirmed', 'staff', '11:00'))
         e(phone, status, source, at)
    join public.customers c on c.shop_id = _shop and c.phone_e164 = e.phone
    join auth.users u on u.email = 'barber-a@example.test'
    join public.shop_members m on m.shop_id = _shop and m.user_id = u.id
    -- One of them, even if the owner has two with the same name.
    join lateral (select * from public.services where shop_id = _shop and name = 'Corte' order by sort, id limit 1) s on true
   cross join lateral (select (_day + e.at::time) at time zone 'America/Argentina/Buenos_Aires' as at) x;
end $$;
