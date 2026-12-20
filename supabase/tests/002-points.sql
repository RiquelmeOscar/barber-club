begin;
select * from no_plan();

create function tests.a() returns uuid language sql as $$ select tests.shop_id('barberia-a') $$;
create function tests.b() returns uuid language sql as $$ select tests.shop_id('barberia-b') $$;
create function tests.k(_n int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-' || lpad(_n::text, 12, '0'))::uuid $$;
create function tests.bal(_last3 text, _slug text default 'barberia-a') returns int language sql security definer as $$
  select balance from public.customers where id = tests.customer(_last3, _slug) $$;

-- Search
select tests.authenticate_as('barber-a');
select is(list_customers(tests.a(), 'joaquin') -> 0 ->> 'first_name', 'Joaquín', 'search ignores missing accents');
select is(list_customers(tests.a(), 'JOAQUÍN') -> 0 ->> 'first_name', 'Joaquín', 'search ignores case and accepts accents');
select is(jsonb_array_length(list_customers(tests.a(), '0102')), 1, 'search still finds a piece of a phone');

-- Sign-up
select is(register_customer(tests.a(), '+5491155550150', ' Ana ', true, tests.k(1)) -> 'customer' ->> 'first_name', 'Ana', 'REG-01: created, name trimmed');
select isnt((select consent_at from customers where id = tests.customer('150')), null, 'REG-01: consent date stored');
select is((select consent_marketing from customers where id = tests.customer('150')), false, 'marketing consent is off by default');
select is((select count(*) from point_events where customer_id = tests.customer('150')), 0::bigint, 'no welcome movement when the rule is 0');
select is((register_customer(tests.a(), '+5491155550150', 'Ana', true, tests.k(1)) ->> 'replayed')::boolean, true, 'sign-up retry returns the same result');
select throws_ok($$select register_customer(tests.a(), '+5491155550150', 'Otra', true, tests.k(2))$$, 'P0001', 'DUPLICATE_PHONE', 'PH-08: one customer per phone');
select throws_ok($$select register_customer(tests.a(), '+5491155550151', 'Leo', false, tests.k(3))$$, 'P0001', 'CONSENT_REQUIRED', 'REG-02: consent required');
select throws_ok($$select register_customer(tests.a(), '+5491155550151', 'Leo', null, tests.k(3))$$, 'P0001', 'CONSENT_REQUIRED', 'REG-02: null is not consent');
select throws_ok($$select register_customer(tests.a(), '+5491155550151', '<script>', true, tests.k(3))$$, 'P0001', 'INVALID_NAME', 'REG-04: markup rejected');
select throws_ok($$select register_customer(tests.a(), '1155550151', 'Leo', true, tests.k(3))$$, 'P0001', 'INVALID_PHONE', 'phone must come normalized');
select is(register_customer(tests.a(), '+5491155550152', 'Leo', true, tests.k(4), '+5491155550199') ->> 'referrer', 'not_found', 'REF-05: unknown referrer is reported');
select is(register_customer(tests.a(), '+5491155550153', 'Eva', true, tests.k(5), '+5491155550153') ->> 'referrer', 'self', 'REF-04: self referral leaves no link');
select is((select referred_by from customers where id = tests.customer('153')), null, 'REF-04: no link stored');

-- Referral
select is(register_customer(tests.a(), '+5491155550154', 'Teo', true, tests.k(6), '+5491155550101') ->> 'referrer', 'linked', 'REF-01: linked');
select is(tests.bal('101'), 45, 'REF-01: no points yet');
select is((add_visit(tests.a(), tests.customer('154'), tests.k(7)) ->> 'referral_credited')::boolean, true, 'REF-02: credited on the first visit');
select is(tests.bal('101'), 50, 'REF-02: referrer gets 5');
select is(tests.bal('154'), 10, 'PT-01: the visit gives 10');

-- Visits
select is((add_visit(tests.a(), tests.customer('154'), tests.k(7)) ->> 'replayed')::boolean, true, 'VIS-04: same key, same result');
select is(tests.bal('154'), 10, 'VIS-04: nothing added');
select throws_ok($$select add_visit(tests.a(), tests.customer('154'), tests.k(8))$$, 'P0001', 'COOLDOWN', 'VIS-01: cooldown');
select throws_ok($$select add_visit(tests.a(), tests.customer('154'), tests.k(8), true, 'x')$$, 'P0001', 'NOT_OWNER', 'VIS-03: barber cannot force');
select throws_ok($$select redeem_reward(tests.a(), tests.customer('154'), '00000000-0000-4000-8000-0000000000e1', tests.k(7))$$, 'P0001', 'INVALID_INPUT', 'a key cannot be reused for another action');
select tests.authenticate_as('owner-a');
select throws_ok($$select add_visit(tests.a(), tests.customer('154'), tests.k(8), true, ' ')$$, 'P0001', 'NOTE_REQUIRED', 'VIS-02: forcing needs a reason');
select lives_ok($$select add_visit(tests.a(), tests.customer('154'), tests.k(8), true, 'Vino con el hijo')$$, 'VIS-02: owner forces');
select is(tests.bal('101'), 50, 'REF-03: second visit gives nothing to the referrer');
select is((select count(*) from audit_log where action = 'visit.force'), 1::bigint, 'forced visit is audited');

-- Redeem
select is(redeem_reward(tests.a(), tests.customer('103'), '00000000-0000-4000-8000-0000000000e1', tests.k(20)) -> 'customer' ->> 'balance', '70', 'RED-01: 120 - 50');
select is(redeem_reward(tests.a(), tests.customer('103'), '00000000-0000-4000-8000-0000000000e1', tests.k(20)) -> 'customer' ->> 'balance', '70', 'redeem retry does not charge twice');
select throws_ok($$select redeem_reward(tests.a(), tests.customer('103'), '00000000-0000-4000-8000-0000000000e2', tests.k(21))$$, 'P0001', 'INSUFFICIENT_POINTS', 'RED-02');
update rewards set active = false where id = '00000000-0000-4000-8000-0000000000e1';
select throws_ok($$select redeem_reward(tests.a(), tests.customer('103'), '00000000-0000-4000-8000-0000000000e1', tests.k(22))$$, 'P0001', 'REWARD_INACTIVE', 'RED-03');
select tests.authenticate_as('owner-b');
select throws_ok($$select redeem_reward(tests.b(), tests.customer('101', 'barberia-b'), '00000000-0000-4000-8000-0000000000e2', tests.k(23))$$, 'P0001', 'REWARD_INACTIVE', 'RED-04: reward of another shop');

-- Welcome points, referrals off and zero point visits (shop B)
select is(register_customer(tests.b(), '+5491155550160', 'Sol', true, tests.k(30), '+5491155550101') -> 'customer' ->> 'balance', '10', 'REG-03: welcome points');
select lives_ok($$select add_visit(tests.b(), tests.customer('160', 'barberia-b'), tests.k(31))$$, 'visit in B');
select is((select count(*) from point_events where type = 'referral'), 0::bigint, 'REF-06: no referral points when the rule is 0');
update shops set pts_per_visit = 0;
select lives_ok($$select register_customer(tests.b(), '+5491155550161', 'Gus', true, tests.k(32))$$, 'another customer in B');
select is(add_visit(tests.b(), tests.customer('161', 'barberia-b'), tests.k(33)) -> 'customer' ->> 'visits', '1', 'PT-02: visit counted with 0 points');
select is((select count(*) from point_events where customer_id = tests.customer('161', 'barberia-b') and type = 'visit'), 0::bigint, 'PT-02: no movement');
select is(add_visit(tests.b(), tests.customer('161', 'barberia-b'), tests.k(33)) -> 'customer' ->> 'visits', '1', 'PT-02: the retry does not count twice');
select throws_ok($$select add_visit(tests.b(), tests.customer('161', 'barberia-b'), tests.k(34))$$, 'P0001', 'COOLDOWN', 'PT-02: cooldown still applies');

-- Adjustments and voids
select tests.authenticate_as('barber-a');
select throws_ok($$select adjust_points(tests.a(), tests.customer('102'), 20, 'x', tests.k(40))$$, 'P0001', 'NOT_OWNER', 'barber cannot adjust');
select throws_ok($$select void_event((select id from point_events limit 1), 'x', tests.k(40))$$, 'P0001', 'NOT_OWNER', 'barber cannot void');
select tests.authenticate_as('owner-a');
select is(adjust_points(tests.a(), tests.customer('102'), 20, 'Cortesía', tests.k(40)) -> 'customer' ->> 'balance', '70', 'owner adjusts');
select throws_ok($$select adjust_points(tests.a(), tests.customer('102'), 20, '', tests.k(41))$$, 'P0001', 'NOTE_REQUIRED', 'reason required');
select throws_ok($$select adjust_points(tests.a(), tests.customer('102'), 900, 'x', tests.k(41))$$, 'P0001', 'ADJUST_LIMIT', 'limit of 500');
select is(void_event((select id from point_events where idempotency_key = tests.k(8)::text), 'Error', tests.k(42)) -> 'customer' ->> 'balance', '10', 'void gives the points back');
select is((select visits from customers where id = tests.customer('154')), 1, 'a voided visit does not count');
select throws_ok($$select void_event((select id from point_events where idempotency_key = tests.k(8)::text), 'Error', tests.k(43))$$, 'P0001', 'ALREADY_VOIDED', 'only once');
select throws_ok($$select void_event((select id from point_events where customer_id = tests.customer('103') and type = 'adjust'), 'Error', tests.k(44))$$, 'P0001', 'VOID_NEGATIVE', 'void cannot leave a negative balance');
-- First visit loaded by mistake, voided, then the real one: allowed, and no second referral credit.
select lives_ok($$select void_event((select id from point_events where idempotency_key = tests.k(7)::text), 'Error', tests.k(45))$$, 'void the first visit');
select lives_ok($$select add_visit(tests.a(), tests.customer('154'), tests.k(46))$$, 'a voided visit does not keep the cooldown running');
select is((select count(*) from point_events where type = 'referral'), 1::bigint, 'one referral credit per person, ever');

-- Anonymize and pause
select lives_ok($$select anonymize_customer(tests.a(), tests.customer('103'))$$, 'owner anonymizes');
select is((select count(*) from customers where id = '00000000-0000-4000-8000-000000000103' and first_name is null and phone_e164 is null), 1::bigint, 'no personal data left');
select throws_ok($$select add_visit(tests.a(), '00000000-0000-4000-8000-000000000103', tests.k(50))$$, 'P0001', 'CUSTOMER_NOT_FOUND', 'anonymized customer cannot operate');
select set_shop_status(tests.a(), 'paused');
select throws_ok($$select add_visit(tests.a(), tests.customer('102'), tests.k(51))$$, 'P0001', 'SHOP_PAUSED', 'VIS-05: paused');
select throws_ok($$select register_customer(tests.a(), '+5491155550170', 'Ivo', true, tests.k(52))$$, 'P0001', 'SHOP_PAUSED', 'no sign-ups while paused');

reset role;
select is_empty($$select c.id from customers c
                  join lateral (select coalesce(sum(points), 0) s from point_events e where e.customer_id = c.id) x on true
                  where c.balance <> x.s$$, 'SEC-06: balance equals the ledger after everything above');
select * from finish();
rollback;
