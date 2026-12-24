begin;
select * from no_plan();
create function tests.a() returns uuid language sql as $$ select tests.shop_id('barberia-a') $$;
-- Local date of the shop. Everything is planned on the Monday after next: never today, never a Sunday.
create function tests.monday() returns date language sql stable as $$
  select (date_trunc('week', now() at time zone 'America/Argentina/Buenos_Aires') + interval '7 days'
          + case when extract(isodow from now() at time zone 'America/Argentina/Buenos_Aires') = 7 then interval '7 days' else interval '0' end)::date $$;
create function tests.svc(_name text) returns uuid language sql stable security definer as $$
  select id from services where shop_id = tests.shop_id('barberia-a') and name = _name $$;
create function tests.key(_n int) returns uuid language sql immutable as $$ select ('10000000-0000-4000-8000-' || lpad(_n::text, 12, '0'))::uuid $$;
-- What the server does for a customer. Each call comes from another address unless told otherwise.
create function tests.ask(_n int, _time text, _staff text default 'barber-a', _svc text default 'Corte', _phone text default '0101', _ip text default null)
returns jsonb language sql security definer as $$
  select public_request_appointment('barberia-a', '+549115555' || _phone, tests.svc(_svc), tests.user_id(_staff),
    tests.monday() + _time::time, tests.key(_n), coalesce(_ip, 'ip' || _n), 'ph' || _phone || _n) $$;
create function tests.times(_staff text, _svc text default 'Corte') returns text language sql stable security definer as $$
  select coalesce(string_agg(t, ' '), '') from jsonb_array_elements(get_availability('barberia-a', tests.svc(_svc), tests.user_id(_staff), tests.monday(), 1) -> 'days') d,
    jsonb_array_elements_text(d -> 'times') t $$;
create temp table t (k text primary key, v jsonb);
grant all on t to public;
create function tests.appt(_n int) returns uuid language sql as $$ select (v ->> 'id')::uuid from t where k = 'id' || _n $$;
create function tests.book(_n int, _time text, _staff text default 'barber-a', _svc text default 'Corte', _outside boolean default false) returns jsonb language sql as $$
  select create_appointment(tests.a(), tests.customer('102'), tests.svc(_svc), tests.user_id(_staff), tests.monday() + _time::time, tests.key(_n), _outside) $$;

-- Examples: applied once on top of the sample data
select is((select count(*) from appointments), 2::bigint, 'the examples have one request and one appointment');
select is(jsonb_array_length(get_public_shop('barberia-b') -> 'staff'), 0, 'barberia-b has nobody taking appointments');
delete from appointments; delete from staff_hours; delete from agenda_blocks;

-- TUR-07: access
select is_empty($$select c.relname, r from pg_class c, unnest(array['anon','authenticated']) r
  where c.relname in ('staff_hours','agenda_blocks','appointments','booking_attempts')
    and has_table_privilege(r, c.oid, 'select,insert,update,delete')$$, 'TUR-07: no direct access to the new tables');
select set_eq($$select proname::text from pg_proc p where pronamespace = 'public'::regnamespace and not exists (select 1 from pg_depend where objid = p.oid and deptype = 'e') and has_function_privilege('anon', oid, 'execute')$$,
  array['get_public_shop','get_availability','get_appointment_status'], 'TUR-07: anon can only run the public functions');
select is_empty($$select proname from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('authenticated', oid, 'execute')
  and proname in ('lock_agenda','agenda_busy','within_hours','free_slots','staff_names','appointment_state','appointment_json','public_request_appointment')$$,
  'TUR-07: internal functions are closed');

-- Hours
select tests.authenticate_as('barber-a');
select throws_ok($$select save_hours(tests.a(), tests.user_id('barber-a'), '[]')$$, 'P0001', 'NOT_OWNER', 'barber cannot set hours');
select tests.authenticate_as('owner-b');
select throws_ok($$select save_hours(tests.a(), tests.user_id('barber-a'), '[]')$$, 'P0001', 'NOT_MEMBER', 'nor another shop');
select tests.authenticate_as('owner-a');
select throws_ok($$select save_hours(tests.a(), tests.user_id('barber-b'), '[]')$$, 'P0001', 'STAFF_UNAVAILABLE', 'only for people of the team');
select throws_ok($$select save_hours(tests.a(), tests.user_id('barber-a'), '[{"weekday":1,"opens":"10:00","closes":"13:00"},{"weekday":1,"opens":"12:00","closes":"15:00"}]')$$, 'P0001', 'INVALID_INPUT', 'overlapping ranges');
select throws_ok($$select save_hours(tests.a(), tests.user_id('barber-a'), '[{"weekday":1,"opens":"13:00","closes":"10:00"}]')$$, '23514', null, 'closing before opening');
select throws_ok($$select save_hours(tests.a(), tests.user_id('barber-a'), '[{"weekday":1,"opens":"08:00","closes":"09:00"},{"weekday":1,"opens":"10:00","closes":"11:00"},{"weekday":1,"opens":"12:00","closes":"13:00"},{"weekday":1,"opens":"14:00","closes":"15:00"}]')$$, 'P0001', 'INVALID_INPUT', 'three ranges a day at most');
select is(tests.times('barber-a'), '', 'RN-16: nobody without hours is offered');
select lives_ok($$select save_hours(tests.a(), tests.user_id('barber-a'), '[{"weekday":1,"opens":"10:00","closes":"13:00"},{"weekday":1,"opens":"15:00","closes":"16:00"}]')$$, 'owner sets the hours');
select tests.authenticate_as('platform-admin');
select lives_ok($$select save_hours(tests.a(), tests.user_id('owner-a'), '[{"weekday":1,"opens":"10:00","closes":"11:00"}]')$$, 'support can set hours');
select throws_ok($$select get_agenda(tests.a())$$, 'P0001', 'NOT_MEMBER', 'support does not see the agenda');
select tests.clear_authentication();
select is(tests.times('barber-a'), '10:00 10:30 11:00 11:30 12:00 12:30 15:00 15:30', 'free times every 30 minutes');
reset role;
update services set duration_minutes = 45 where id = tests.svc('Corte + barba');
select is(tests.times('barber-a', 'Corte + barba'), '10:00 10:30 11:00 11:30 12:00 15:00', 'TUR-05: the whole service fits before closing');
select is((select array_agg(k order by k) from jsonb_object_keys(get_public_shop('barberia-a') -> 'staff' -> 0) k), array['id','name'], 'only the name of the barber is public');
update shop_members set display_name = null where user_id = tests.user_id('barber-a');
select ok(get_public_shop('barberia-a') ->> 'staff' like '%"Barbero"%' and get_public_shop('barberia-a')::text not like '%@%', 'without a name it says Barbero, never the email');
update shop_members set display_name = 'Barbero A' where user_id = tests.user_id('barber-a');

-- Requests
insert into t select 'r1', tests.ask(1, '10:00');
select is((select v ->> 'status' from t where k = 'r1'), 'ok', 'a customer asks');
select is((select v -> 'appointment' ->> 'state' from t where k = 'r1'), 'pending', 'RN-18: it waits for an answer');
select ok((select v::text !~ 'Lucas|5555' from t where k = 'r1'), 'TUR-08: no customer data in the answer');
select is(tests.ask(1, '10:00') ->> 'status', 'ok', 'TUR-09: the same key again');
select is((select count(*) from appointments), 1::bigint, 'TUR-09: is not a second request');
select is(tests.ask(1, '11:00') ->> 'status', 'invalid', 'TUR-09: the key does not work for something else');
select is(tests.times('barber-a'), '10:30 11:00 11:30 12:00 12:30 15:00 15:30', 'TUR-03: a request holds the time');
select is(tests.ask(2, '10:00', 'barber-a', 'Corte', '0102') ->> 'status', 'slot_taken', 'TUR-01: same time');
select is(tests.ask(3, '10:15', 'barber-a', 'Corte', '0102') ->> 'status', 'slot_taken', 'only offered times can be asked');
select is(tests.ask(4, '10:00', 'owner-a', 'Corte', '0102') ->> 'status', 'ok', 'TUR-02: same time, another barber');
select is(tests.ask(5, '10:00', 'nobody', 'Corte', '0103') ->> 'status', 'slot_taken', 'TUR-04: anyone, but nobody is free');
select is(tests.ask(6, '10:30', 'nobody', 'Corte', '0103') -> 'appointment' ->> 'staff', 'Barbero A', 'RN-22: anyone, tied: first by name');
select is(tests.ask(7, '10:30', 'nobody', 'Corte', '0103') -> 'appointment' ->> 'staff', 'Dueño A', 'RN-22: the one left');
select is(tests.ask(8, '12:00', 'barber-a', 'Corte', '0103') ->> 'status', 'limit', 'TUR-10: two open requests at most');
select is(tests.ask(9, '12:00', 'barber-a', 'Corte', '0199') ->> 'status', 'not_registered', 'RN-20: only people in the club');
select is((select ok from booking_attempts where ip_hash = 'ip9'), false, 'TUR-10: a rejected request leaves its trace');
select is((select count(*) from lookup_attempts where ip_hash = 'ip9' and not ok), 1::bigint, 'and counts for the points lookup too');
select is((select count(*) from booking_attempts where ip_hash = 'ip8' and ok), 1::bigint, 'the trace says if the person exists, whatever the answer');
select tests.ask(20 + n, '12:00', 'barber-a', 'Corte', '019' || n, 'same') from generate_series(1, 3) n;
select is(tests.ask(24, '12:00', 'barber-a', 'Corte', '0101', 'same') ->> 'status', 'verify', 'three misses in a row ask for a human');
insert into booking_attempts (ip_hash, phone_hash, ok) select 'busy', 'x' || n, true from generate_series(1, 10) n;
select is(tests.ask(25, '12:00', 'barber-a', 'Corte', '0101', 'busy') ->> 'status', 'rate_limited', 'TUR-10: limit per address');
insert into booking_attempts (ip_hash, phone_hash, ok) select 'y' || n, 'ph010126', true from generate_series(1, 5) n;
select is(tests.ask(26, '12:00') ->> 'status', 'rate_limited', 'TUR-10: limit per phone');
select is(get_appointment_status('barberia-a', tests.key(1)) ->> 'state', 'pending', 'the device that asked can see the answer');
select is(get_appointment_status('barberia-b', tests.key(1)), null, 'only in its shop');
select is(get_appointment_status('barberia-a', gen_random_uuid()), null, 'and only with its key');
select ok(get_appointment_status('barberia-a', tests.key(1))::text !~ 'Lucas|5555', 'TUR-08: the state has no customer data');
select ok(get_availability('barberia-a', tests.svc('Corte'))::text !~ 'Lucas|5555|Barbero', 'TUR-08: nor do the free times');

-- Decisions
insert into t select 'id' || n, jsonb_build_object('id', id) from appointments a join lateral (select n from generate_series(1, 9) n
  where a.request_hash = encode(sha256(convert_to(tests.key(n)::text, 'UTF8')), 'hex')) x on true;
select tests.authenticate_as('barber-a');
-- Lucas and somebody else share 10:00 with different people: their order is not fixed.
select ok(get_agenda(tests.a(), tests.monday()) ->> 'appointments' like '%Lucas%', 'the barber sees the agenda');
select is(get_panel('barberia-a') -> 'pending_appointments', 'null'::jsonb, 'the counter is for the owner');
select throws_ok($$select decide_appointment(tests.a(), tests.appt(1), true, tests.key(101))$$, 'P0001', 'NOT_OWNER', 'TUR-06: barber cannot accept');
select throws_ok($$select cancel_appointment(tests.a(), tests.appt(1), tests.key(101))$$, 'P0001', 'NOT_OWNER', 'TUR-06: nor cancel');
select throws_ok($$select create_appointment(tests.a(), tests.customer('101'), tests.svc('Corte'), tests.user_id('barber-a'), tests.monday() + time '12:00', tests.key(101))$$, 'P0001', 'NOT_OWNER', 'TUR-06: nor book');
select throws_ok($$select create_block(tests.a(), null, tests.monday() + time '12:00', tests.monday() + time '13:00', tests.key(101))$$, 'P0001', 'NOT_OWNER', 'TUR-06: nor block');
select tests.authenticate_as('platform-admin');
select throws_ok($$select decide_appointment(tests.a(), tests.appt(1), true, tests.key(101))$$, 'P0001', 'NOT_MEMBER', 'TUR-06: nor support');
select tests.authenticate_as('owner-b');
select throws_ok($$select decide_appointment(tests.a(), tests.appt(1), true, tests.key(101))$$, 'P0001', 'NOT_MEMBER', 'TUR-06: nor another shop');
select throws_ok($$select decide_appointment(tests.shop_id('barberia-b'), tests.appt(1), true, tests.key(101))$$, 'P0001', 'APPOINTMENT_CLOSED', 'TUR-06: not even through its own shop');
select tests.clear_authentication();
select throws_ok($$select decide_appointment(tests.a(), null, true, tests.key(101))$$, '42501', null, 'TUR-06: nor anon');
select tests.authenticate_as('owner-a');
select is(get_panel('barberia-a') ->> 'pending_appointments', '4', 'the owner sees how many wait');
select lives_ok($$select decide_appointment(tests.a(), tests.appt(1), true, tests.key(101))$$, 'the owner accepts');
select is(decide_appointment(tests.a(), tests.appt(1), true, tests.key(101)) ->> 'replayed', 'true', 'TUR-09: accepting again with the same key');
select throws_ok($$select decide_appointment(tests.a(), tests.appt(4), true, tests.key(101))$$, 'P0001', 'INVALID_INPUT', 'TUR-09: the key is of another appointment');
select throws_ok($$select decide_appointment(tests.a(), tests.appt(1), false, tests.key(102))$$, 'P0001', 'APPOINTMENT_CLOSED', 'already answered');
select is(get_appointment_status('barberia-a', tests.key(1)) ->> 'state', 'confirmed', 'the customer sees it');
select lives_ok($$select decide_appointment(tests.a(), tests.appt(4), false, tests.key(103))$$, 'the owner rejects');
select is(tests.times('owner-a'), '10:00', 'TUR-03: a rejected request frees the time');
select lives_ok($$select cancel_appointment(tests.a(), tests.appt(1), tests.key(104))$$, 'the owner cancels');
select is(tests.times('barber-a'), '10:00 11:00 11:30 12:00 12:30 15:00 15:30', 'and the time is free again');
select throws_ok($$select cancel_appointment(tests.a(), tests.appt(6), tests.key(105))$$, 'P0001', 'APPOINTMENT_CLOSED', 'a request is rejected, not cancelled');
reset role;
update appointments set expires_at = now() where id = tests.appt(6);
select is(get_appointment_status('barberia-a', tests.key(6)) ->> 'state', 'expired', 'TUR-03: it expires by itself');
select is(tests.times('barber-a'), '10:00 10:30 11:00 11:30 12:00 12:30 15:00 15:30', 'TUR-03: and frees the time');
select tests.authenticate_as('owner-a');
select throws_ok($$select decide_appointment(tests.a(), tests.appt(6), true, tests.key(106))$$, 'P0001', 'APPOINTMENT_CLOSED', 'too late to accept');

-- Booked by the owner
select lives_ok($$select tests.book(201, '11:00')$$, 'RN-19: the owner books');
select is(tests.book(201, '11:00') ->> 'replayed', 'true', 'TUR-09: same key, same appointment');
select throws_ok($$select tests.book(201, '12:00')$$, 'P0001', 'INVALID_INPUT', 'TUR-09: same key, another time');
select throws_ok($$select tests.book(202, '10:45')$$, 'P0001', 'SLOT_TAKEN', 'TUR-01: overlaps the start');
select throws_ok($$select tests.book(202, '11:25')$$, 'P0001', 'SLOT_TAKEN', 'TUR-01: overlaps the end');
select lives_ok($$select tests.book(203, '11:30')$$, 'TUR-01: right after is fine');
select lives_ok($$select tests.book(204, '10:30')$$, 'TUR-01: right before is fine');
select throws_ok($$select tests.book(205, '18:00')$$, 'P0001', 'OUTSIDE_HOURS', 'RN-24: outside hours asks first');
select lives_ok($$select tests.book(205, '18:00', 'barber-a', 'Corte', true)$$, 'RN-24: and then books');
select throws_ok($$select tests.book(206, '18:10', 'barber-a', 'Corte', true)$$, 'P0001', 'SLOT_TAKEN', 'RN-24: never on top of another');
select throws_ok($$select tests.book(206, '12:02')$$, 'P0001', 'INVALID_INPUT', 'every 5 minutes');
select throws_ok($$select create_appointment(tests.a(), tests.customer('102'), tests.svc('Corte'), tests.user_id('barber-a'), date_trunc('day', now()::timestamp) - interval '2 days', tests.key(207), true)$$, 'P0001', 'PAST_TIME', 'not in the past');
select throws_ok($$select create_appointment(tests.a(), tests.customer('101', 'barberia-b'), tests.svc('Corte'), tests.user_id('barber-a'), tests.monday() + time '12:00', tests.key(207))$$, 'P0001', 'CUSTOMER_NOT_FOUND', 'not for a customer of another shop');
select throws_ok($$select tests.book(207, '12:00', 'barber-b')$$, 'P0001', 'STAFF_UNAVAILABLE', 'nor with a barber of another shop');
select is(tests.ask(30, '12:00', 'barber-a', 'Corte', '0102') ->> 'status', 'ok', 'RN-21: what the owner books does not count');
select results_eq($$select balance, visits from customers where id = tests.customer('102')$$, $$values (50, 5)$$, 'TUR-13: appointments do not touch points nor visits');
select lives_ok($$select add_visit(tests.a(), tests.customer('102'), tests.key(300))$$, 'TUR-13: nor the wait between cuts');

-- Blocks
select is(create_block(tests.a(), tests.user_id('barber-a'), tests.monday() + time '15:00', tests.monday() + time '15:30', tests.key(401)) ->> 'appointments', '0', 'the owner blocks');
select lives_ok($$select create_block(tests.a(), tests.user_id('barber-a'), tests.monday() + time '15:00', tests.monday() + time '15:30', tests.key(401))$$, 'TUR-09: again');
select is(jsonb_array_length(get_agenda(tests.a(), tests.monday()) -> 'blocks'), 1, 'TUR-09: one block');
select is(tests.times('barber-a'), '10:00 12:30 15:30', 'TUR-05: a block takes the time');
select throws_ok($$select tests.book(208, '15:00', 'barber-a', 'Corte', true)$$, 'P0001', 'SLOT_TAKEN', 'RN-24: never on top of a block');
select is(create_block(tests.a(), null, tests.monday() + time '00:00', tests.monday() + 1 + time '00:00', tests.key(402)) ->> 'appointments', '6', 'blocking the whole shop tells how many are there');
select is(tests.times('owner-a') || tests.times('barber-a'), '', 'and nobody is free');
select lives_ok($$select decide_appointment(tests.a(), (get_agenda(tests.a()) -> 'pending' -> 0 ->> 'id')::uuid, true, tests.key(403))$$, 'a request under a block can still be accepted');
select throws_ok($$select create_block(tests.a(), null, tests.monday() + time '12:00', tests.monday() + time '11:00', tests.key(404))$$, 'P0001', 'INVALID_INPUT', 'backwards block');
select throws_ok($$select create_block(tests.a(), null, tests.monday() + time '12:00', tests.monday() + 61 + time '12:01', tests.key(404))$$, 'P0001', 'INVALID_INPUT', '60 days at most');
select lives_ok($$select delete_block(tests.a(), tests.key(402))$$, 'the owner removes the block');
select is(tests.times('barber-a'), '10:00 12:30 15:30', 'and the times come back');

-- Settings
select lives_ok($$select save_settings(tests.a(), jsonb_build_object('services', (select jsonb_agg(s - 'duration_minutes') from jsonb_array_elements(get_panel('barberia-a') -> 'services') s)))$$, 'prices saved without durations');
select is((select s ->> 'duration_minutes' from jsonb_array_elements(get_panel('barberia-a') -> 'services') s where s ->> 'name' = 'Corte + barba'), '45', 'TUR-14: the duration stays');
select throws_ok($$select save_settings(tests.a(), '{"services":[{"name":"Corte","price":1,"duration_minutes":7}]}')$$, '23514', null, 'durations every 5 minutes');
select lives_ok($$select save_settings(tests.a(), '{"services":[{"name":"Otro","price":1,"duration_minutes":60}]}')$$, 'TUR-11: a service with appointments can be removed');
select is(get_agenda(tests.a(), tests.monday()) -> 'appointments' -> 0 ->> 'service', 'Corte', 'TUR-11: the appointment remembers it');

-- Midnight
select save_hours(tests.a(), tests.user_id('owner-a'), '[{"weekday":1,"opens":"22:00","closes":"23:55"}]');
select lives_ok($$select create_appointment(tests.a(), tests.customer('103'), tests.svc('Otro'), tests.user_id('owner-a'), tests.monday() + time '22:30', tests.key(501))$$, 'late appointment');
select ok(get_agenda(tests.a(), tests.monday())::text like '%Joaquín%' and get_agenda(tests.a(), tests.monday() + 1)::text not like '%Joaquín%', 'TUR-12: it belongs to the day of the shop');

-- TUR-18: several days at once
select is(get_agenda(tests.a(), tests.monday() - 1, 2) -> 'appointments', get_agenda(tests.a(), tests.monday()) -> 'appointments', 'TUR-18: the range includes its last day, until midnight');
select ok(get_agenda(tests.a(), tests.monday() - 2, 2)::jsonb -> 'appointments' = '[]', 'TUR-18: and nothing after it');
select is(get_agenda(tests.a(), null, 367) -> 'appointments', get_agenda(tests.a(), tests.monday()) -> 'appointments', 'TUR-18: from today, a whole year');
select is(get_agenda(tests.a(), tests.monday(), 1), get_agenda(tests.a(), tests.monday()), 'TUR-18: one day unless told otherwise');
select throws_ok(format('select get_agenda(tests.a(), null, %s)', n), 'P0001', 'INVALID_INPUT', 'TUR-18: no range of ' || n) from unnest(array['0', '801', 'null']) n;
select tests.authenticate_as('owner-b');
select throws_ok($$select get_agenda(tests.a(), null, 30)$$, 'P0001', 'NOT_MEMBER', 'TUR-18: only for the team');
select tests.clear_authentication();
select throws_ok($$select get_agenda(tests.a(), null, 30)$$, '42501', null, 'TUR-18: closed for anon');
select tests.authenticate_as('owner-a');

-- Leaving
select lives_ok($$select anonymize_customer(tests.a(), tests.customer('103'))$$, 'customer leaves');
reset role;
select is((select status from appointments where service_name = 'Otro'), 'cancelled', 'TUR-11: cancelled, not deleted');
insert into appointments (shop_id, customer_id, staff_id, service_name, price, duration_minutes, starts_at, ends_at, status, expires_at, source)
values (tests.a(), tests.customer('101'), tests.user_id('barber-a'), 'Corte', 1, 30, now() + interval '20 days', now() + interval '20 days 30 minutes', 'pending', now() + interval '1 day', 'customer');
select tests.authenticate_as('owner-a');
select lives_ok($$select remove_member(tests.a(), tests.user_id('barber-a'))$$, 'RN-28: removing someone is immediate');
select is(jsonb_array_length(get_agenda(tests.a()) -> 'orphans'), 4, 'RN-28: their appointments stay in sight');
select throws_ok($$select decide_appointment(tests.a(), (get_agenda(tests.a()) -> 'pending' -> 0 ->> 'id')::uuid, true, tests.key(601))$$, 'P0001', 'STAFF_UNAVAILABLE', 'TUR-11: their request cannot be accepted');
select lives_ok($$select decide_appointment(tests.a(), (get_agenda(tests.a()) -> 'pending' -> 0 ->> 'id')::uuid, false, tests.key(602))$$, 'TUR-11: but it can be rejected');

-- Pause
select set_shop_status(tests.a(), 'paused');
select is(jsonb_array_length(get_availability('barberia-a', tests.svc('Otro')) -> 'days'), 0, 'RN-26: paused, no times');
select is(tests.ask(40, '22:00', 'owner-a', 'Otro', '0101') ->> 'status', 'paused', 'RN-26: nor requests');
select throws_ok($$select create_appointment(tests.a(), tests.customer('101'), tests.svc('Otro'), tests.user_id('owner-a'), tests.monday() + time '22:00', tests.key(701))$$, 'P0001', 'SHOP_PAUSED', 'RN-26: nor bookings');
select lives_ok($$select cancel_appointment(tests.a(), (get_agenda(tests.a()) -> 'orphans' -> 0 ->> 'id')::uuid, tests.key(702))$$, 'RN-26: cancelling works');

select * from finish();
rollback;
