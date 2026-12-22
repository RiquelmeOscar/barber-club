// Plays the part of Supabase (PostgREST rpc, Auth and the public-lookup function) on top of PGlite.
// No Node imports: the local server wraps it in HTTP and the public demo calls it inside the browser.
// Sign-in has no password, so it must never serve shared data outside this machine.
import type { PGliteInterface } from '@electric-sql/pglite';
import {
  appointmentRequestSchema, appointmentResponseSchema, emailSchema, isErrorCode, lookupRequestSchema, lookupResponseSchema, phoneSchema,
} from '@barber/shared';

const LOOKUP_MIN_MS = 150;
/** Stands in for the Turnstile token until the real widget is configured. */
export const LOCAL_HUMAN_TOKEN = 'local-human';

export interface ApiRequest {
  method: string;
  /** For example /api/rpc/my_context. */
  path: string;
  /** Parsed JSON body of a POST. */
  body?: unknown;
  authorization?: string;
  ip: string;
}
export interface ApiResponse {
  status: number;
  payload: unknown;
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (value: string) =>
  hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));

/** Maps a Postgres error to a stable code. Never forwards its text: it may quote row values. */
export function toHttpError(error: unknown, where: string): HttpError {
  if (error instanceof HttpError) return error;
  const { code, message } = error as { code?: string; message?: string };
  // In the demo the database runs in a worker that only passes the message on, without the code.
  if ((code === 'P0001' || code === undefined) && isErrorCode(message)) return new HttpError(400, message);
  if (code === '42501') return new HttpError(403, 'FORBIDDEN');
  if (code && /^(22|23)/.test(code)) return new HttpError(400, 'INVALID_INPUT');
  console.error(`[local-api] unexpected error in ${where} (${code ?? (error as Error).name})`);
  return new HttpError(500, 'UNEXPECTED');
}

export function createHandler(db: PGliteInterface, options: { salt: string }) {
  const signatures = new Map<string, Set<string>>();

  async function argNames(name: string): Promise<Set<string>> {
    const known = signatures.get(name);
    if (known) return known;
    const { rows } = await db.query<{ args: string[] | null }>(
      `select proargnames as args from pg_proc where pronamespace = 'public'::regnamespace and proname = $1`,
      [name],
    );
    if (!rows[0]) throw new HttpError(404, 'UNEXPECTED');
    const args = new Set(rows[0].args ?? []);
    signatures.set(name, args);
    return args;
  }

  /** Same contract as supabase.rpc(): runs with the caller's role and claims, so RLS and grants apply. */
  async function rpc(name: string, args: Record<string, unknown>, userId: string | null): Promise<unknown> {
    const allowed = await argNames(name);
    const keys = Object.keys(args);
    if (keys.some((k) => !allowed.has(k))) throw new HttpError(400, 'INVALID_INPUT');
    const role = userId ? 'authenticated' : 'anon';
    return db.transaction(async (tx) => {
      const claims = userId ? { sub: userId, role } : { role };
      await tx.query(`select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`, [
        JSON.stringify(claims),
        role,
      ]);
      // Both the function and argument names were checked against the catalog.
      const list = keys.map((k, i) => `"${k}" => $${i + 1}`).join(', ');
      const { rows } = await tx.query<{ result: unknown }>(
        `select public."${name}"(${list}) as result`,
        keys.map((k) => args[k]),
      );
      return rows[0]?.result ?? null;
    });
  }

  async function publicLookup(body: Record<string, unknown>, ip: string): Promise<unknown> {
    const started = performance.now();
    const parsed = lookupRequestSchema.safeParse(body);
    if (!parsed.success) return { status: 'invalid_phone' };
    const { slug, phone, verificationToken } = parsed.data;
    const { rows } = await db.query<{ result: unknown }>('select public.public_lookup($1, $2, $3, $4, $5) as result', [
      slug,
      phone,
      await sha256(`${options.salt}:ip:${ip}`),
      await sha256(`${options.salt}:phone:${phone}`),
      verificationToken === LOCAL_HUMAN_TOKEN,
    ]);
    const result = lookupResponseSchema.parse(rows[0]?.result);
    // Same response time whether the customer exists or not.
    await new Promise((done) => setTimeout(done, LOOKUP_MIN_MS - (performance.now() - started)));
    return result;
  }

  async function requestAppointment(body: Record<string, unknown>, ip: string): Promise<unknown> {
    const started = performance.now();
    if (!phoneSchema.safeParse(body.phone).success) return { status: 'invalid_phone' };
    const parsed = appointmentRequestSchema.safeParse(body);
    if (!parsed.success) return { status: 'invalid' };
    const { slug, phone, service, staff, date, time, key, verificationToken } = parsed.data;
    const { rows } = await db.query<{ result: unknown }>(
      'select public.public_request_appointment($1, $2, $3, $4, $5, $6, $7, $8, $9) as result',
      [
        slug,
        phone,
        service,
        staff,
        `${date} ${time}`,
        key,
        await sha256(`${options.salt}:ip:${ip}`),
        await sha256(`${options.salt}:phone:${phone}`),
        verificationToken === LOCAL_HUMAN_TOKEN,
      ],
    );
    const result = appointmentResponseSchema.parse(rows[0]?.result);
    // Same response time whether the customer exists or not.
    await new Promise((done) => setTimeout(done, LOOKUP_MIN_MS - (performance.now() - started)));
    return result;
  }

  async function sessionUser(authorization: string | undefined): Promise<string | null> {
    const token = /^Bearer ([a-f0-9]{64})$/.exec(authorization ?? '')?.[1];
    if (!token) return null;
    const { rows } = await db.query<{ user_id: string }>(
      `select user_id from local.sessions where token_hash = $1 and created_at > now() - interval '7 days'`,
      [await sha256(token)],
    );
    if (!rows[0]) throw new HttpError(401, 'UNAUTHENTICATED');
    return rows[0].user_id;
  }

  async function signIn(body: Record<string, unknown>) {
    const email = emailSchema.safeParse(body.email);
    if (!email.success) throw new HttpError(400, 'INVALID_EMAIL');
    const token = randomToken();
    const tokenHash = await sha256(token);
    await db.transaction(async (tx) => {
      const { rows } = await tx.query<{ id: string }>(
        `insert into auth.users (email) values ($1) on conflict (email) do update set email = excluded.email returning id`,
        [email.data],
      );
      await tx.query('insert into local.sessions (token_hash, user_id) values ($1, $2)', [tokenHash, rows[0]!.id]);
    });
    return { token };
  }

  async function testUsers() {
    const { rows } = await db.query(
      `select u.email, exists (select 1 from platform_admins a where a.user_id = u.id) as is_admin,
              coalesce((select jsonb_agg(jsonb_build_object('role', m.role, 'shop', s.name, 'slug', s.slug) order by s.name)
                          from shop_members m join shops s on s.id = m.shop_id
                         where m.user_id = u.id and s.status <> 'archived'), '[]') as shops
         from auth.users u order by u.created_at, u.id`,
    );
    return rows;
  }

  async function route({ method, path, body, authorization, ip }: ApiRequest): Promise<unknown> {
    if (method === 'GET' && path === '/api/auth/test-users') return testUsers();
    if (method !== 'POST') throw new HttpError(404, 'UNEXPECTED');
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'INVALID_INPUT');
    const args = body as Record<string, unknown>;

    if (path === '/api/auth/sign-in') return signIn(args);
    if (path === '/api/functions/public-lookup') return publicLookup(args, ip);
    if (path === '/api/functions/request-appointment') return requestAppointment(args, ip);
    if (path === '/api/auth/sign-out') {
      const token = authorization?.slice('Bearer '.length) ?? '';
      await db.query('delete from local.sessions where token_hash = $1', [await sha256(token)]);
      return null;
    }
    const name = /^\/api\/rpc\/([a-z_]+)$/.exec(path)?.[1];
    if (!name) throw new HttpError(404, 'UNEXPECTED');
    return rpc(name, args, await sessionUser(authorization));
  }

  return async (request: ApiRequest): Promise<ApiResponse> => {
    try {
      return { status: 200, payload: (await route(request)) ?? null };
    } catch (error) {
      const http = toHttpError(error, request.path);
      const detail = http.code === 'COOLDOWN' ? (error as { detail?: string }).detail : undefined;
      return { status: http.status, payload: detail === undefined ? { code: http.code } : { code: http.code, detail } };
    }
  };
}
