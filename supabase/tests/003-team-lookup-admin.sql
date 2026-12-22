begin;
select * from no_plan();
create function tests.a() returns uuid language sql as $$ select tests.shop_id('barberia-a') $$;
create temp table t (k text primary key, v jsonb);
grant all on t to public;

-- Invitations
select tests.authenticate_as('barber-a');
select throws_ok($$select invite_member(tests.a(), 'ana@example.test', 'barber')$$, 'P0001', 'NOT_OWNER', 'INV-02');
select tests.authenticate_as('owner-a');
insert into t select 'i1', invite_member(tests.a(), ' Outsider@example.test ', 'barber');
select is((select v ->> 'email' from t where k = 'i1'), 'outsider@example.test', 'INV-01: created, email normalized');
insert into t select 'i2', invite_member(tests.a(), 'outsider@example.test', 'barber');
select is((select count(*) from shop_invites), 1::bigint, 'INV-05: the open invitation is reused');
select throws_ok($$select invite_member(tests.a(), 'barber-a@example.test', 'barber')$$, 'P0001', 'ALREADY_MEMBER', 'already in the team');
select throws_ok($$select invite_member(tests.a(), 'no-es-mail', 'barber')$$, 'P0001', 'INVALID_EMAIL', 'invalid email');
select throws_ok($$select token_hash from shop_invites$$, '42501', null, 'token hash is not readable');
select throws_ok($$select accept_invite((select v ->> 'token' from t where k = 'i2'), 'X')$$, 'P0001', 'INVITE_EMAIL_MISMATCH', 'another email cannot accept');
select tests.authenticate_as('outsider');
select throws_ok($$select accept_invite((select v ->> 'token' from t where k = 'i1'), 'Oli')$$, 'P0001', 'INVITE_NOT_FOUND', 'the replaced link stops working');
reset role;
update shop_invites set expires_at = now() - interval '1 second';
select tests.authenticate_as('outsider');
select throws_ok($$select accept_invite((select v ->> 'token' from t where k = 'i2'), 'Oli')$$, 'P0001', 'INVITE_EXPIRED', 'INV-04');
reset role;
update shop_invites set expires_at = now() + interval '1 day';
select tests.authenticate_as('outsider');
select is(accept_invite((select v ->> 'token' from t where k = 'i2'), 'Oli') ->> 'role', 'barber', 'INV-03: joins with the right role');
select is((select count(*) from customers), 3::bigint, 'INV-03: now sees the shop customers');
select throws_ok($$select accept_invite((select v ->> 'token' from t where k = 'i2'), 'Oli')$$, 'P0001', 'INVITE_USED', 'single use link');
select tests.authenticate_as('owner-a');
select lives_ok($$select remove_member(tests.a(), tests.user_id('outsider'))$$, 'owner removes');
select tests.authenticate_as('outsider');
select is((select count(*) from customers), 0::bigint, 'INV-07: access is gone at once');
select throws_ok($$select list_customers(tests.a())$$, 'P0001', 'NOT_MEMBER', 'INV-07: functions too');
select tests.authenticate_as('owner-a');
select lives_ok($$select invite_member(tests.a(), 'p' || n || '@example.test', 'barber') from generate_series(1, 8) n$$, 'ten invitations a day');
select throws_ok($$select invite_member(tests.a(), 'p9@example.test', 'barber')$$, 'P0001', 'INVITE_LIMIT', 'INV-06');

-- Settings
insert into t values ('before', get_panel('barberia-a'));
select lives_ok($$select save_settings(tests.a(), '{"pts_per_visit":15}')$$, 'a screen saves only its part');
select is(get_panel('barberia-a') - 'pts_per_visit', (select v - 'pts_per_visit' from t where k = 'before'), 'the parts not sent stay as they were');
select is(get_panel('barberia-a') ->> 'pts_per_visit', '15', 'the part sent is saved');
select lives_ok($$select save_settings(tests.a(), '{"services":[{"name":"Barba","price":5000}]}')$$, 'prices on their own');
select is(get_panel('barberia-a') -> 'rewards', (select v -> 'rewards' from t where k = 'before'), 'saving prices keeps the rewards');
select is(get_panel('barberia-a') -> 'services' -> 0 ->> 'name', 'Barba', 'prices saved');
select lives_ok($$select save_settings(tests.a(), '{"tagline":""}')$$, 'the tagline can be emptied');
select is(get_panel('barberia-a') ->> 'tagline', null, 'empty tagline stored as none');
select throws_ok($$select save_settings(tests.a(), '{"rewards":null}')$$, 'P0001', 'INVALID_INPUT', 'a broken list does not wipe the saved one');
select throws_ok($$select save_settings(tests.a(), '{"services":{}}')$$, 'P0001', 'INVALID_INPUT', 'nor an object in its place');
insert into t values ('cfg', '{"name":"Barbería A","tagline":"","brand_color":"#F5E663","pts_per_visit":12,"pts_per_referral":0,"pts_welcome":0,"visit_cooldown_minutes":60,
  "rewards":[{"id":"00000000-0000-4000-8000-0000000000e2","name":"Corte gratis","cost":90},{"name":"Gorra","description":"Con logo","cost":200}],
  "services":[{"name":"Corte","price":13000}]}');
select lives_ok($$select save_settings(tests.a(), (select v from t where k = 'cfg'))$$, 'owner saves settings');
select results_eq($$select name, cost from rewards where active order by cost$$, $$values ('Corte gratis', 90), ('Gorra', 200)$$, 'rewards replaced, old one retired');
select is((select count(*) from audit_log where action = 'rewards.update' and detail -> 'before' ->> 'cost' = '100' and detail -> 'after' ->> 'cost' = '90'), 1::bigint, 'reward cost change audited');
select throws_ok($$select save_settings(tests.a(), jsonb_set((select v from t where k = 'cfg'), '{pts_per_visit}', '2000'))$$, '23514', null, 'out of range rule');
select throws_ok($$select save_settings(tests.a(), jsonb_set((select v from t where k = 'cfg'), '{rewards}', (select jsonb_agg(jsonb_build_object('name', 'Premio', 'cost', n)) from generate_series(1, 21) n)))$$,
                 'P0001', 'TOO_MANY_REWARDS', '21 rewards');

-- Public data
select tests.clear_authentication();
select is(get_public_shop('no-existe'), null, 'unknown shop');
select is((select array_agg(k order by k) from jsonb_object_keys(get_public_shop('barberia-a')) k),
  array['brand_color','name','pts_per_referral','pts_per_visit','pts_welcome','rewards','services','slug','staff','status','tagline','timezone'],
  'public shop has only public data');

-- Lookup (the API calls it as service_role)
reset role;
insert into t select 'l1', public_lookup('barberia-a', '+5491155550101', 'ip1', 'ph1');
select is((select array_agg(k order by k) from jsonb_object_keys((select v from t where k = 'l1')) k),
  array['first_name','found','next_reward','paused','points','recent','rewards','status'], 'LKP-01 / LKP-06: only allowed fields');
select is((select v ->> 'points' from t where k = 'l1'), '45', 'LKP-01: points');
select is((select jsonb_array_length(v -> 'recent') from t where k = 'l1'), 5, 'LKP-01: recent movements');
select is(public_lookup('barberia-b', '+5491155550101', 'ip1', 'ph1') ->> 'points', '90', 'LKP-05: own balance per shop');
select is(public_lookup('barberia-a', '+5491155550199', 'ip1', 'ph9'), '{"status":"ok","found":false}', 'LKP-02: nothing else when not found');
select is(public_lookup('barberia-a', '+5491155550101', 'ip1', 'ph1') ->> 'status', 'ok', 'fourth');
select is(public_lookup('barberia-a', '+5491155550101', 'ip1', 'ph1') ->> 'status', 'ok', 'fifth');
select is(public_lookup('barberia-a', '+5491155550101', 'ip1', 'ph1') ->> 'status', 'rate_limited', 'LKP-03: the sixth in a minute is limited');
select public_lookup('barberia-a', '+549115555018' || n, 'ip2', 'px' || n) from generate_series(1, 3) n;
select is(public_lookup('barberia-a', '+5491155550101', 'ip2', 'ph2') ->> 'status', 'verify', 'LKP-04: asks for verification after 3 failures');
select is(public_lookup('barberia-a', '+5491155550101', 'ip2', 'ph2', true) ->> 'status', 'ok', 'LKP-04: continues once verified');
insert into lookup_attempts (ip_hash, ok, at) values ('old', false, now() - interval '31 days');
select is(purge_lookup_attempts(), 1, 'only old attempts are purged');

-- Platform admin
select tests.authenticate_as('platform-admin');
insert into t select 's1', create_shop('Barbería Ñandú', 'nueva@example.test');
select is((select v ->> 'slug' from t where k = 's1'), 'barberia-nandu', 'RLS-12: admin creates a shop');
select is(create_shop('Barbería Ñandú', 'nueva@example.test') ->> 'slug', 'barberia-nandu-2', 'repeated name gets a suffix');
select is(create_shop('Admin', 'nueva@example.test') ->> 'slug', 'barberia-admin', 'reserved slug is changed');
select is(strpos(admin_list_shops()::text, 'Lucas') + strpos(admin_list_shops()::text, '+549'), 0, 'the list has no customer data');
select is(strpos(list_activity(tests.a())::text, 'Lucas') + strpos(list_activity(tests.a())::text, 'demora'), 0, 'support activity hides names and notes');
select is(get_panel('barberia-a') ->> 'role', 'support', 'admin opens the panel in support mode');
select get_panel('barberia-a');
select is((select count(*) from audit_log where action = 'support.open'), 1::bigint, 'support access is audited by the database');
select throws_ok($$select add_visit(tests.a(), tests.customer('101'), gen_random_uuid())$$, 'P0001', 'NOT_MEMBER', 'support cannot add visits');
select set_shop_status(tests.a(), 'paused', 'Abuso');
select tests.authenticate_as('owner-a');
select throws_ok($$select set_shop_status(tests.a(), 'active')$$, 'P0001', 'PLATFORM_HOLD', 'owner cannot lift a platform pause');
select throws_ok($$select set_shop_status(tests.a(), 'archived')$$, 'P0001', 'NOT_ADMIN', 'archiving is for the platform');

select * from finish();
rollback;
