-- Local test data only (docs/06). Fictitious people, phones 11 5555-0100 to 0199.
-- Balances always come from point_events, never written directly.

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'owner-a@example.test'),
  ('00000000-0000-4000-8000-0000000000a2', 'barber-a@example.test'),
  ('00000000-0000-4000-8000-0000000000b1', 'owner-b@example.test'),
  ('00000000-0000-4000-8000-0000000000b2', 'barber-b@example.test'),
  ('00000000-0000-4000-8000-0000000000c1', 'outsider@example.test'),
  ('00000000-0000-4000-8000-0000000000d1', 'platform-admin@example.test');

insert into public.platform_admins values ('00000000-0000-4000-8000-0000000000d1');

insert into public.shops
  (id, slug, name, tagline, brand_color, pts_per_visit, pts_per_referral, pts_welcome, setup_completed_at, created_at) values
  ('00000000-0000-4000-8000-00000000000a', 'barberia-a', 'Barbería A', 'Cortes con historia', '#f0802f', 10, 5, 0, now(), now() - interval '60 days'),
  ('00000000-0000-4000-8000-00000000000b', 'barberia-b', 'Barbería B', 'Navaja y toalla', '#17744a', 20, 0, 10, now(), now() - interval '30 days');

insert into public.shop_members (shop_id, user_id, role, display_name) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1', 'owner', 'Dueño A'),
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a2', 'barber', 'Barbero A'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000b1', 'owner', 'Dueña B'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000b2', 'barber', 'Barbera B');

insert into public.rewards (id, shop_id, name, description, cost, sort) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000a', '10% de descuento', 'En tu próximo corte', 50, 1),
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-00000000000a', 'Corte gratis', null, 100, 2);

insert into public.services (shop_id, name, price, sort) values
  ('00000000-0000-4000-8000-00000000000a', 'Corte', 12000, 1),
  ('00000000-0000-4000-8000-00000000000a', 'Corte + barba', 16000, 2),
  ('00000000-0000-4000-8000-00000000000a', 'Barba', 8000, 3),
  ('00000000-0000-4000-8000-00000000000b', 'Corte', 14000, 1),
  ('00000000-0000-4000-8000-00000000000b', 'Afeitado con navaja', 9000, 2);

insert into public.customers (id, shop_id, phone_e164, first_name, consent_at, created_by, created_at) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-00000000000a', '+5491155550101', 'Lucas', now() - interval '50 days', '00000000-0000-4000-8000-0000000000a2', now() - interval '50 days'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-00000000000a', '+5491155550102', 'Martina', now() - interval '50 days', '00000000-0000-4000-8000-0000000000a2', now() - interval '50 days'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-00000000000a', '+5491155550103', 'Joaquín', now() - interval '50 days', '00000000-0000-4000-8000-0000000000a1', now() - interval '50 days'),
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-00000000000b', '+5491155550101', 'Lucas', now() - interval '25 days', '00000000-0000-4000-8000-0000000000b2', now() - interval '25 days');

-- A: 45, 50 and 120 points. B: the same phone as Lucas, with 90.
insert into public.point_events (shop_id, customer_id, type, points, note, idempotency_key, created_by, created_at)
select '00000000-0000-4000-8000-00000000000a', c::uuid, t, p, n, 'seed-a-' || row_number() over (),
       -- only owners can adjust
       case when t = 'adjust' then '00000000-0000-4000-8000-0000000000a1'::uuid else '00000000-0000-4000-8000-0000000000a2'::uuid end,
       now() - make_interval(days => d)
from (values
  ('00000000-0000-4000-8000-000000000101', 'visit', 10, null, 45),
  ('00000000-0000-4000-8000-000000000101', 'visit', 10, null, 31),
  ('00000000-0000-4000-8000-000000000101', 'visit', 10, null, 17),
  ('00000000-0000-4000-8000-000000000101', 'visit', 10, null, 3),
  ('00000000-0000-4000-8000-000000000101', 'adjust', 5, 'Cortesía por demora', 2),
  ('00000000-0000-4000-8000-000000000102', 'visit', 10, null, 44),
  ('00000000-0000-4000-8000-000000000102', 'visit', 10, null, 34),
  ('00000000-0000-4000-8000-000000000102', 'visit', 10, null, 24),
  ('00000000-0000-4000-8000-000000000102', 'visit', 10, null, 14),
  ('00000000-0000-4000-8000-000000000102', 'visit', 10, null, 4),
  ('00000000-0000-4000-8000-000000000103', 'adjust', 110, 'Puntos del club anterior', 48),
  ('00000000-0000-4000-8000-000000000103', 'visit', 10, null, 5)
) as e(c, t, p, n, d);

insert into public.point_events (shop_id, customer_id, type, points, idempotency_key, created_by, created_at)
select '00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-000000000201', t, p,
       'seed-b-' || d, '00000000-0000-4000-8000-0000000000b2', now() - make_interval(days => d)
from (values ('welcome', 10, 25), ('visit', 20, 24), ('visit', 20, 18), ('visit', 20, 11), ('visit', 20, 4)) as e(t, p, d);
