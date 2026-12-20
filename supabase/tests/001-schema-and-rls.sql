begin;
select * from no_plan();

-- Catalog
select is_empty($$select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity$$,
                'every public table has RLS');
select is_empty($$select table_name, privilege_type from information_schema.role_table_grants
                  where grantee = 'anon' and table_schema = 'public'
                    and table_name in (select relname from pg_class where relnamespace = 'public'::regnamespace and relrowsecurity)$$,
                'RLS-01: anon has no table privileges');
select is_empty($$select c.id from customers c
                  join lateral (select coalesce(sum(points), 0) s from point_events e where e.customer_id = c.id) x on true
                  where c.balance <> x.s$$, 'SEC-06: balance equals the ledger');
select results_eq($$select first_name, balance from customers where shop_id = tests.shop_id('barberia-a') order by balance$$,
                  $$values ('Lucas', 45), ('Martina', 50), ('Joaquín', 120)$$, 'seed balances');

-- Constraints
select throws_ok($$insert into shops (slug, name) values ('Mi Barbería!', 'X1')$$, '23514', null, 'invalid slug');
select throws_ok($$insert into shops (slug, name, brand_color) values ('color-malo', 'X1', 'rojo')$$, '23514', null, 'invalid color');
select throws_ok($$update shops set pts_per_visit = 5000 where slug = 'barberia-a'$$, '23514', null, 'points out of range');
select throws_ok($$insert into customers (shop_id, phone_e164, first_name, consent_at) values (tests.shop_id('barberia-a'), '1155550150', 'X', now())$$,
                 '23514', null, 'phone must be E.164');
select throws_ok($$insert into customers (shop_id, phone_e164, first_name, consent_at) values (tests.shop_id('barberia-a'), '+541155550150', 'X', now())$$,
                 '23514', null, 'Argentine phone must carry the mobile 9');
select throws_ok($$insert into customers (shop_id, phone_e164, first_name, consent_at) values (tests.shop_id('barberia-a'), '+5491155550101', 'X', now())$$,
                 '23505', null, 'one customer per phone and shop');
select throws_ok($$insert into point_events (shop_id, customer_id, type, points, idempotency_key) values (tests.shop_id('barberia-a'), tests.customer('102'), 'redeem', -60, 'neg')$$,
                 '23514', null, 'PT-06: balance cannot go negative');
select throws_ok($$insert into point_events (shop_id, customer_id, type, points, idempotency_key) values (tests.shop_id('barberia-a'), tests.customer('102'), 'visit', 10, 'seed-a-1')$$,
                 '23505', null, 'duplicate idempotency key');
select throws_ok($$insert into point_events (shop_id, customer_id, type, points, idempotency_key) values (tests.shop_id('barberia-b'), tests.customer('102'), 'visit', 10, 'cross')$$,
                 'P0001', 'CUSTOMER_NOT_FOUND', 'event shop must match the customer shop');
select throws_ok($$update point_events set points = 1$$, 'P0001', 'IMMUTABLE', 'ledger cannot be updated, not even by postgres');
select throws_ok($$delete from point_events$$, 'P0001', 'IMMUTABLE', 'ledger cannot be deleted, not even by postgres');

-- Barber A
select tests.authenticate_as('barber-a');
select is((select count(*) from customers where shop_id = tests.shop_id('barberia-a')), 3::bigint, 'RLS-02: barber-a sees customers of A');
select is((select count(*) from customers where shop_id = tests.shop_id('barberia-b')), 0::bigint, 'RLS-03: barber-a does not see customers of B');
select is((select count(*) from point_events where shop_id = tests.shop_id('barberia-b')), 0::bigint, 'barber-a does not see movements of B');
select throws_ok($$select add_visit(tests.shop_id('barberia-b'), tests.customer('101', 'barberia-b'), gen_random_uuid())$$, 'P0001', 'NOT_MEMBER', 'RLS-04: no visits in B');
select throws_ok($$select add_visit(tests.shop_id('barberia-a'), tests.customer('101', 'barberia-b'), gen_random_uuid())$$, 'P0001', 'CUSTOMER_NOT_FOUND', 'RLS-04: no customer of B through A');
select throws_ok($$insert into point_events (shop_id, customer_id, type, points, idempotency_key) values (tests.shop_id('barberia-a'), tests.customer('101'), 'adjust', 500, 'x')$$,
                 '42501', null, 'RLS-05: no direct insert in the ledger');
select throws_ok($$update point_events set points = 500$$, '42501', null, 'RLS-06: no update in the ledger');
select throws_ok($$delete from point_events$$, '42501', null, 'RLS-06: no delete in the ledger');
select throws_ok($$update customers set balance = 500$$, '42501', null, 'no direct update of customers');
select throws_ok($$update shop_members set role = 'owner'$$, '42501', null, 'RLS-07: barber cannot promote themselves');
select throws_ok($$select set_member_role(tests.shop_id('barberia-a'), tests.user_id('barber-a'), 'owner')$$, 'P0001', 'NOT_OWNER', 'RLS-07: nor through the function');
update shops set pts_per_visit = 999;
update rewards set cost = 1;
select is((select pts_per_visit from shops), 10, 'RLS-08: barber cannot edit rules');
select is((select min(cost) from rewards), 50, 'RLS-08: barber cannot edit rewards');
select throws_ok($$select save_settings(tests.shop_id('barberia-a'), '{}')$$, 'P0001', 'NOT_OWNER', 'RLS-08: nor through the function');
select is((select count(*) from audit_log), 0::bigint, 'barber cannot read the audit log');
select throws_ok($$select create_shop('Otra', 'x@example.test')$$, 'P0001', 'NOT_ADMIN', 'RLS-12: barber cannot create shops');

-- Owner A
select tests.authenticate_as('owner-a');
select lives_ok($$update shops set pts_per_visit = 15 where slug = 'barberia-a'$$, 'RLS-09: owner-a edits A');
select is((select (detail -> 'before' ->> 'pts_per_visit') || '>' || (detail -> 'after' ->> 'pts_per_visit') from audit_log where action = 'shops.update'),
          '10>15', 'rule change is audited with both values');
select throws_ok($$update shops set status = 'archived'$$, '42501', null, 'owner cannot touch the status column');
select throws_ok($$delete from audit_log$$, '42501', null, 'audit log cannot be deleted');
select throws_ok($$select save_settings(tests.shop_id('barberia-b'), '{}')$$, 'P0001', 'NOT_MEMBER', 'RLS-10: owner-a cannot edit B');
select throws_ok($$select remove_member(tests.shop_id('barberia-a'), tests.user_id('owner-a'))$$, 'P0001', 'LAST_OWNER', 'RLS-13: last owner stays');
select throws_ok($$select set_member_role(tests.shop_id('barberia-a'), tests.user_id('owner-a'), 'barber')$$, 'P0001', 'LAST_OWNER', 'RLS-13: last owner cannot be demoted');
select throws_ok($$select create_shop('Otra', 'x@example.test')$$, 'P0001', 'NOT_ADMIN', 'RLS-12: owner cannot create shops');

-- Outsider
select tests.authenticate_as('outsider');
select is((select count(*) from shops) + (select count(*) from customers) + (select count(*) from point_events)
        + (select count(*) from rewards) + (select count(*) from shop_members), 0::bigint, 'RLS-11: outsider sees nothing');

-- Platform admin
select tests.authenticate_as('platform-admin');
select is((select count(*) from customers), 0::bigint, 'platform admin does not read customers');

-- Anonymous
select tests.clear_authentication();
select throws_ok($$select * from customers$$, '42501', null, 'RLS-01: anon cannot read customers');
select throws_ok($$select find_customer(tests.shop_id('barberia-a'), '+5491155550101')$$, '42501', null, 'anon cannot call team functions');
select throws_ok($$select public_lookup('barberia-a', '+5491155550101', 'x', 'y')$$, '42501', null, 'anon cannot skip the lookup limits');

select * from finish();
rollback;
