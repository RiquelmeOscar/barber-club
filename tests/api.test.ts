// Local API over HTTP: the same calls the web app makes.
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../apps/local-api/src/app.ts';
import { openDb, type Db } from '../apps/local-api/src/db.ts';
import { readSearch } from '../apps/web/src/panel/search.ts';

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const LUCAS = '00000000-0000-4000-8000-000000000101';
const MARTINA = '00000000-0000-4000-8000-000000000102';
const DISCOUNT = '00000000-0000-4000-8000-0000000000e1';

let db: Db;
let server: ReturnType<typeof createApp>;
let base: string;

beforeAll(async () => {
  db = await openDb();
  server = createApp(db);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);
afterAll(async () => {
  server.close();
  await db.close();
});

async function post(path: string, body: object, token?: string) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each test knows its payload
  return { status: res.status, body: (await res.json()) as any };
}
const signIn = async (name: string): Promise<string> =>
  (await post('/api/auth/sign-in', { email: `${name}@example.test` })).body.token;

describe('access', () => {
  it('SEC-05: a session only reaches its own shop', async () => {
    const token = await signIn('barber-a');
    expect((await post('/api/rpc/list_customers', { _shop: A }, token)).body).toHaveLength(3);
    expect((await post('/api/rpc/list_customers', { _shop: B }, token)).body.code).toBe('NOT_MEMBER');
  });
  it('without a session only public functions work', async () => {
    expect((await post('/api/rpc/get_public_shop', { _slug: 'barberia-a' })).body.name).toBe('Barbería A');
    expect((await post('/api/rpc/list_customers', { _shop: A })).status).toBe(403);
    expect((await post('/api/rpc/public_lookup', { _slug: 'barberia-a', _phone: 'x', _ip_hash: 'x', _phone_hash: 'x' })).status).toBe(403);
  });
  it('internal helpers are not callable', async () => {
    const token = await signIn('barber-a');
    expect((await post('/api/rpc/create_invite', { _shop: A, _email: 'x@example.test', _role: 'owner' }, token)).status).toBe(403);
    expect((await post('/api/rpc/customer_json', { _customer: LUCAS }, token)).status).toBe(403);
  });
  it('signing out ends the session', async () => {
    const token = await signIn('barber-a');
    await post('/api/auth/sign-out', {}, token);
    expect((await post('/api/rpc/my_context', {}, token)).status).toBe(401);
  });
  it('rejects requests addressed to another host', async () => {
    const status = await new Promise((done) => {
      request(`${base}/api/auth/test-users`, { headers: { host: 'evil.example' } }, (res) => done(res.statusCode)).end();
    });
    expect(status).toBe(403);
  });
  it('SEC-01: SQL in values and argument names has no effect', async () => {
    const token = await signIn('barber-a');
    const injected = await post('/api/rpc/list_customers', { _shop: A, _query: `'; drop table customers; --` }, token);
    expect(injected.body).toEqual([]);
    expect((await post('/api/rpc/list_customers', { _shop: A, '_query" => \'\') --': 1 }, token)).body.code).toBe('INVALID_INPUT');
    expect((await post('/api/rpc/list_customers', { _shop: A }, token)).body).toHaveLength(3);
  });
});

describe('cashier', () => {
  it('one search box finds people by name or by any way of writing their phone', async () => {
    const token = await signIn('barber-a');
    const find = async (text: string) =>
      (await post('/api/rpc/list_customers', { _shop: A, _query: readSearch(text).query }, token)).body.map((c: { first_name: string }) => c.first_name);
    for (const text of ['mart', ' MARTINA ', '0102', '11 5555-0102', '011 15 5555-0102', '+54 9 11 5555 0102']) {
      expect(await find(text), text).toEqual(['Martina']);
    }
    expect(await find('')).toHaveLength(3);
    expect(await find('11 5555-0199')).toEqual([]);
  });
  it('offers to sign up only a complete phone', () => {
    expect(readSearch('011 15 5555-0199').phone).toBe('+5491155550199');
    for (const text of ['', 'Martina', '0102', '5555-0199']) expect(readSearch(text).phone, text).toBeNull();
  });
  it('CON-03: ten retries with one key make one visit', async () => {
    const token = await signIn('barber-a');
    const key = randomUUID();
    const all = await Promise.all(
      Array.from({ length: 10 }, () => post('/api/rpc/add_visit', { _shop: A, _customer: LUCAS, _key: key }, token)),
    );
    expect(all.map((r) => r.body.customer.balance)).toEqual(Array(10).fill(55));
  });
  it('a second visit explains how long to wait', async () => {
    const token = await signIn('barber-a');
    const res = await post('/api/rpc/add_visit', { _shop: A, _customer: LUCAS, _key: randomUUID() }, token);
    expect(res.body).toEqual({ code: 'COOLDOWN', detail: '120' });
  });
  it('twenty redemptions with points for one: only one goes through', async () => {
    // PGlite runs them one after the other: this checks the rule, not row locking (CON-01).
    const token = await signIn('barber-a');
    const all = await Promise.all(
      Array.from({ length: 20 }, () =>
        post('/api/rpc/redeem_reward', { _shop: A, _customer: MARTINA, _reward: DISCOUNT, _key: randomUUID() }, token),
      ),
    );
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    expect(all.filter((r) => r.body.code === 'INSUFFICIENT_POINTS')).toHaveLength(19);
  });
});

describe('public lookup', () => {
  const lookup = (phone: string, extra = {}) => post('/api/functions/public-lookup', { slug: 'barberia-a', phone, ...extra });

  it('finds the customer however the phone is written, without leaking it', async () => {
    const res = await lookup('011 15 5555-0101');
    expect(res.body).toMatchObject({ found: true, first_name: 'Lucas' });
    expect(JSON.stringify(res.body)).not.toMatch(/\+549|55550101|[0-9a-f]{8}-[0-9a-f]{4}/);
  });
  it('invalid phones do not reach the database', async () => {
    expect((await lookup('5555-0101')).body).toEqual({ status: 'invalid_phone' });
  });
  it('LKP-04: asks for verification after three failures', async () => {
    for (const n of [1, 2, 3]) expect((await lookup(`11 5555 019${n}`)).body.found).toBe(false);
    expect((await lookup('11 5555 0101')).body).toEqual({ status: 'verify' });
    expect((await lookup('11 5555 0101', { verificationToken: 'local-human' })).body.found).toBe(true);
    expect((await lookup('11 5555 0101')).body).toEqual({ status: 'rate_limited' });
  });
  it('stores no phone and logs none on failure', async () => {
    const { rows } = await db.query<{ dump: string }>('select jsonb_agg(l)::text as dump from lookup_attempts l');
    expect(rows[0]!.dump).not.toContain('55550101');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const query = vi.spyOn(db, 'query').mockRejectedValueOnce(new Error('boom +5491155550101'));
    expect((await lookup('11 5555 0101')).body).toEqual({ code: 'UNEXPECTED' });
    expect(log.mock.calls.flat().join()).not.toContain('5555');
    query.mockRestore();
    log.mockRestore();
  });
});
