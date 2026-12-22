// The API without HTTP: what the public demo runs inside the browser.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openDb, readSources, type Db } from '../apps/local-api/src/db.ts';
import { createHandler, toHttpError, type ApiRequest } from '../apps/local-api/src/handler.ts';
import { migrate } from '../apps/local-api/src/migrate.ts';

const A = '00000000-0000-4000-8000-00000000000a';

let db: Db;
let handle: ReturnType<typeof createHandler>;

beforeAll(async () => {
  db = await openDb();
  handle = createHandler(db, { salt: 'test-salt' });
}, 60_000);
afterAll(() => db.close());

const post = (path: string, body: unknown, token?: string) =>
  handle({ method: 'POST', path, body, ip: '', ...(token && { authorization: `Bearer ${token}` }) } satisfies ApiRequest);

describe('handler', () => {
  it('signs in and calls functions with the session', async () => {
    const signIn = await post('/api/auth/sign-in', { email: 'barber-a@example.test' });
    expect(signIn.status).toBe(200);
    const { token } = signIn.payload as { token: string };
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    const list = await post('/api/rpc/list_customers', { _shop: A }, token);
    expect(list).toMatchObject({ status: 200 });
    expect(list.payload).toHaveLength(3);
  });
  it('lists the test users with a GET', async () => {
    const res = await handle({ method: 'GET', path: '/api/auth/test-users', ip: '' });
    expect((res.payload as { email: string }[]).map((u) => u.email)).toContain('owner-a@example.test');
  });
  it('answers unknown paths and bad bodies with stable codes', async () => {
    expect(await post('/api/nothing', {})).toEqual({ status: 404, payload: { code: 'UNEXPECTED' } });
    expect(await post('/api/rpc/list_customers', [1, 2])).toEqual({ status: 400, payload: { code: 'INVALID_INPUT' } });
    expect(await post('/api/rpc/list_customers', 'text')).toEqual({ status: 400, payload: { code: 'INVALID_INPUT' } });
  });
  it('rejects a session that does not exist', async () => {
    expect(await post('/api/rpc/my_context', {}, 'f'.repeat(64))).toEqual({
      status: 401,
      payload: { code: 'UNAUTHENTICATED' },
    });
  });
  it('looks up a customer by phone', async () => {
    const res = await post('/api/functions/public-lookup', { slug: 'barberia-a', phone: '11 5555-0101' });
    expect(res.payload).toMatchObject({ found: true, first_name: 'Lucas' });
  });
});

describe('errors', () => {
  it('keeps the business reason when the demo worker drops the database code', () => {
    expect(toHttpError(new Error('COOLDOWN'), 'test')).toMatchObject({ status: 400, code: 'COOLDOWN' });
    expect(toHttpError(Object.assign(new Error('COOLDOWN'), { code: 'P0001' }), 'test')).toMatchObject({ status: 400, code: 'COOLDOWN' });
  });
});

describe('migrate', () => {
  it('can run again on a ready database without touching its data', async () => {
    const count = async () => (await db.query<{ n: number }>('select count(*)::int as n from customers')).rows[0]!.n;
    const before = await count();
    await migrate(db, readSources());
    expect(await count()).toBe(before);
  });
});
