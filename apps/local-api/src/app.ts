// LOCAL ONLY. Plays the part of Supabase (PostgREST rpc, Auth and the public-lookup function)
// on top of PGlite. Sign-in has no password, so it must never be exposed outside this machine.
import { createHash, randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { emailSchema, isErrorCode, lookupRequestSchema, lookupResponseSchema } from '@barber/shared';
import type { Db } from './db.ts';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const MAX_BODY = 100_000;
const LOOKUP_MIN_MS = 150;
/** Stands in for the Turnstile token until the real widget is configured. */
const LOCAL_HUMAN_TOKEN = 'local-human';

class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'INVALID_INPUT');
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'INVALID_INPUT');
    chunks.push(chunk);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // falls through
  }
  throw new HttpError(400, 'INVALID_INPUT');
}

/** Maps a Postgres error to a stable code. Never forwards its text: it may quote row values. */
function toHttpError(error: unknown, where: string): HttpError {
  if (error instanceof HttpError) return error;
  const { code, message } = error as { code?: string; message?: string };
  if (code === 'P0001' && isErrorCode(message)) return new HttpError(400, message);
  if (code === '42501') return new HttpError(403, 'FORBIDDEN');
  if (code && /^(22|23)/.test(code)) return new HttpError(400, 'INVALID_INPUT');
  console.error(`[local-api] unexpected error in ${where} (${code ?? (error as Error).name})`);
  return new HttpError(500, 'UNEXPECTED');
}

export function createApp(db: Db): Server {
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
    const salt = process.env.LOOKUP_HASH_SALT || 'local-only-salt';
    const { rows } = await db.query<{ result: unknown }>(
      'select public.public_lookup($1, $2, $3, $4, $5) as result',
      [slug, phone, sha256(`${salt}:ip:${ip}`), sha256(`${salt}:phone:${phone}`), verificationToken === LOCAL_HUMAN_TOKEN],
    );
    const result = lookupResponseSchema.parse(rows[0]?.result);
    // Same response time whether the customer exists or not.
    await new Promise((done) => setTimeout(done, LOOKUP_MIN_MS - (performance.now() - started)));
    return result;
  }

  async function sessionUser(req: IncomingMessage): Promise<string | null> {
    const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? '')?.[1];
    if (!token) return null;
    const { rows } = await db.query<{ user_id: string }>(
      `select user_id from local.sessions where token_hash = $1 and created_at > now() - interval '7 days'`,
      [sha256(token)],
    );
    if (!rows[0]) throw new HttpError(401, 'UNAUTHENTICATED');
    return rows[0].user_id;
  }

  async function signIn(body: Record<string, unknown>) {
    const email = emailSchema.safeParse(body.email);
    if (!email.success) throw new HttpError(400, 'INVALID_EMAIL');
    const token = randomBytes(32).toString('hex');
    await db.transaction(async (tx) => {
      const { rows } = await tx.query<{ id: string }>(
        `insert into auth.users (email) values ($1) on conflict (email) do update set email = excluded.email returning id`,
        [email.data],
      );
      await tx.query('insert into local.sessions (token_hash, user_id) values ($1, $2)', [sha256(token), rows[0]!.id]);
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

  async function route(req: IncomingMessage): Promise<unknown> {
    // Another site resolving to 127.0.0.1 must not reach this server.
    const host = (req.headers.host ?? '').replace(/:\d+$/, '');
    if (!LOCAL_HOSTS.has(host)) throw new HttpError(403, 'FORBIDDEN');
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (req.method === 'GET' && path === '/api/auth/test-users') return testUsers();
    if (req.method !== 'POST') throw new HttpError(404, 'UNEXPECTED');

    const body = await readJson(req);
    if (path === '/api/auth/sign-in') return signIn(body);
    if (path === '/api/functions/public-lookup') return publicLookup(body, req.socket.remoteAddress ?? '');
    if (path === '/api/auth/sign-out') {
      const token = req.headers.authorization?.slice('Bearer '.length) ?? '';
      await db.query('delete from local.sessions where token_hash = $1', [sha256(token)]);
      return null;
    }
    const name = /^\/api\/rpc\/([a-z_]+)$/.exec(path)?.[1];
    if (!name) throw new HttpError(404, 'UNEXPECTED');
    return rpc(name, body, await sessionUser(req));
  }

  return createServer((req, res) => {
    const send = (status: number, payload: unknown) => {
      res.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      res.end(JSON.stringify(payload));
    };
    route(req).then(
      (result) => send(200, result ?? null),
      (error: unknown) => {
        const http = toHttpError(error, (req.url ?? '').split('?')[0]!);
        const detail = http.code === 'COOLDOWN' ? (error as { detail?: string }).detail : undefined;
        send(http.status, { code: http.code, detail });
      },
    );
  });
}
