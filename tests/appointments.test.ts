// Asking for an appointment through the API, and the examples on databases already in use.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openDb, readSources, type Db } from '../apps/local-api/src/db.ts';
import { createHandler } from '../apps/local-api/src/handler.ts';
import { migrate } from '../apps/local-api/src/migrate.ts';
import { appointmentResponseSchema, serviceSchema, weekSchema } from '../packages/shared/src/index.ts';

let db: Db;
let handle: ReturnType<typeof createHandler>;
let service: string;
/** Two free days with their times, from the examples. */
let days: { date: string; times: string[] }[];

const post = async (path: string, body: object, ip = '1') =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each test knows its payload
  (await handle({ method: 'POST', path: `/api/${path}`, body, ip })) as { status: number; payload: any };
const ask = async (extra: object = {}, ip?: string) =>
  (await post('functions/request-appointment', {
    slug: 'barberia-a', phone: '11 5555-0103', service, staff: null, date: days[1]!.date, time: days[1]!.times[0], key: randomUUID(), ...extra,
  }, ip)).payload;

beforeAll(async () => {
  db = await openDb();
  handle = createHandler(db, { salt: 'test-salt' });
  const shop = (await post('rpc/get_public_shop', { _slug: 'barberia-a' })).payload;
  service = shop.services[0].id;
  days = (await post('rpc/get_availability', { _slug: 'barberia-a', _service: service })).payload.days;
}, 60_000);
afterAll(() => db.close());

describe('request-appointment', () => {
  it('anyone can see the free times, quickly', async () => {
    const started = performance.now();
    await post('rpc/get_availability', { _slug: 'barberia-a', _service: service });
    expect(performance.now() - started).toBeLessThan(1000);
    expect(days.length).toBeGreaterThan(15);
    expect(days[0]!.times[0]).toMatch(/^\d\d:\d\d$/);
  });
  it('asks however the phone is written, without leaking who it is', async () => {
    const key = randomUUID();
    const res = await ask({ phone: '011 15 5555-0103', key });
    expect(res).toMatchObject({ status: 'ok', appointment: { state: 'pending', service: 'Corte' } });
    expect(JSON.stringify(res)).not.toMatch(/Joaquín|5555/);
    expect(await ask({ key })).toEqual(res);
    const status = await post('rpc/get_appointment_status', { _slug: 'barberia-a', _key: key });
    expect(status.payload).toEqual(res.appointment);
  });
  it('explains what is wrong without reaching the database', async () => {
    expect(await ask({ phone: '5555-0103' })).toEqual({ status: 'invalid_phone' });
    for (const bad of [{ key: 'x' }, { date: '2026-13-40' }, { time: '25:00' }, { service: 'x' }]) expect(await ask(bad)).toEqual({ status: 'invalid' });
  });
  it('asks for a human after three unknown phones, and goes on once verified', async () => {
    for (const n of [1, 2, 3]) expect(await ask({ phone: `11 5555 019${n}` }, '2')).toEqual({ status: 'not_registered' });
    expect(await ask({}, '2')).toEqual({ status: 'verify' });
    expect((await ask({ verificationToken: 'local-human', time: days[1]!.times[1] }, '2')).status).toBe('ok');
    expect(await ask({}, '2')).toEqual({ status: 'limit' });
  });
  it('the points lookup is not used up by asking', async () => {
    const res = await post('functions/public-lookup', { slug: 'barberia-a', phone: '11 5555-0101' }, '1');
    expect(res.payload.found).toBe(true);
  });
  it('only the server can run the database function', async () => {
    const res = await post('rpc/public_request_appointment', {
      _slug: 'barberia-a', _phone: 'x', _service: service, _staff: null, _starts: '2030-01-01 10:00', _key: randomUUID(), _ip_hash: 'x', _phone_hash: 'x',
    });
    expect(res.status).toBe(403);
  });
});

describe('the owner, through the API', () => {
  const A = '00000000-0000-4000-8000-00000000000a';
  const owner = async (name: string, args: object) => {
    const { payload } = await post('auth/sign-in', { email: 'owner-a@example.test' });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each test knows its payload
    return (await handle({ method: 'POST', path: `/api/rpc/${name}`, body: args, ip: '', authorization: `Bearer ${payload.token}` })) as { status: number; payload: any };
  };
  it('books with the date and time of the shop, and is warned outside hours', async () => {
    const book = (time: string, outside: boolean) => owner('create_appointment', {
      _shop: A, _customer: '00000000-0000-4000-8000-000000000102', _service: service, _staff: '00000000-0000-4000-8000-0000000000a2',
      _starts: `${days[5]!.date} ${time}`, _key: randomUUID(), _outside_hours: outside,
    });
    expect((await book('23:00', false)).payload).toEqual({ code: 'OUTSIDE_HOURS' });
    expect((await book('23:00', true)).status).toBe(200);
    const agenda = (await owner('get_agenda', { _shop: A, _date: days[5]!.date })).payload;
    expect(agenda.appointments).toHaveLength(1);
    expect(new Date(agenda.appointments[0].starts_at).toISOString()).toMatch(/T02:00:00/);
  });
  it('blocks and loads hours', async () => {
    const block = await owner('create_block', { _shop: A, _staff: null, _starts: `${days[6]!.date} 00:00`, _ends: `${days[7]!.date} 00:00`, _key: randomUUID() });
    expect(block.payload.appointments).toBe(0);
    const saved = await owner('save_hours', { _shop: A, _user: '00000000-0000-4000-8000-0000000000a1', _hours: [{ weekday: 1, opens: '09:00', closes: '12:00' }] });
    expect(saved.status).toBe(200);
  });
});

describe('schemas', () => {
  it('an extra field in the answer is an error', () => {
    const appointment = { state: 'pending', starts_at: 'x', service: 'Corte', staff: null };
    expect(appointmentResponseSchema.safeParse({ status: 'ok', appointment }).success).toBe(true);
    expect(appointmentResponseSchema.safeParse({ status: 'ok', appointment: { ...appointment, phone: 'x' } }).success).toBe(false);
  });
  it('TUR-14: a service without duration is sent without it', () => {
    expect(serviceSchema.parse({ name: 'Corte', price: 1 })).not.toHaveProperty('duration_minutes');
    expect(serviceSchema.safeParse({ name: 'Corte', price: 1, duration_minutes: 7 }).success).toBe(false);
  });
  it('checks a week the way the database does', () => {
    const ok = (...hours: [number, string, string][]) => weekSchema.safeParse(hours.map(([weekday, opens, closes]) => ({ weekday, opens, closes }))).success;
    expect(ok([1, '10:00', '13:00'], [1, '13:00', '20:00'], [2, '10:00', '13:00'])).toBe(true);
    expect(ok()).toBe(true);
    expect(ok([1, '13:00', '10:00'])).toBe(false);
    expect(ok([1, '10:00', '13:00'], [1, '12:00', '20:00'])).toBe(false);
    expect(ok([1, '', '13:00'])).toBe(false);
    expect(ok([1, '10:03', '13:00'])).toBe(false);
  });
});

describe('TUR-17: examples on a database already in use', () => {
  const count = async (used: Db, table: string) => (await used.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0]!.n;
  const reopen = async (change: string) => {
    const sources = readSources();
    const used = await openDb(undefined, { ...sources, seedAppointments: '' });
    await used.exec(`delete from local.migrations where name = 'seed-appointments'; ${change}`);
    await migrate(used, sources);
    return used;
  };
  it('adds them once to the data that was there', async () => {
    const used = await reopen('');
    expect(await count(used, 'appointments')).toBe(2);
    await migrate(used, readSources());
    expect(await count(used, 'appointments')).toBe(2);
    await used.close();
  }, 60_000);
  it('starts even if the people or the shop are gone', async () => {
    const used = await reopen(`delete from shop_members where role = 'barber'; update customers set phone_e164 = null, first_name = null;`);
    expect(await count(used, 'appointments')).toBe(0);
    expect(await count(used, 'staff_hours')).toBe(6);
    await used.close();
    const empty = await reopen(`update shops set slug = 'otra' where slug = 'barberia-a'`);
    expect(await count(empty, 'staff_hours')).toBe(0);
    await empty.close();
  }, 60_000);
  it('leaves hours somebody already loaded', async () => {
    const used = await reopen(`insert into staff_hours (shop_id, user_id, weekday, opens, closes) select shop_id, user_id, 0, '08:00', '09:00' from shop_members where role = 'owner'`);
    expect(await count(used, 'staff_hours')).toBe(2);
    expect(await count(used, 'appointments')).toBe(0);
    await used.close();
  }, 60_000);
});
