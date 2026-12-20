// LOCAL ONLY. HTTP wrapper around the handler. Sign-in has no password, so it must never be
// exposed outside this machine.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { Db } from './db.ts';
import { createHandler, HttpError, type ApiResponse } from './handler.ts';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const MAX_BODY = 100_000;

async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'INVALID_INPUT');
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'INVALID_INPUT');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw new HttpError(400, 'INVALID_INPUT');
  }
}

export function createApp(db: Db): Server {
  const handle = createHandler(db, { salt: process.env.LOOKUP_HASH_SALT || 'local-only-salt' });

  async function respond(req: IncomingMessage): Promise<ApiResponse> {
    try {
      // Another site resolving to 127.0.0.1 must not reach this server.
      const host = (req.headers.host ?? '').replace(/:\d+$/, '');
      if (!LOCAL_HOSTS.has(host)) throw new HttpError(403, 'FORBIDDEN');
      const path = new URL(req.url ?? '/', 'http://localhost').pathname;
      const body = req.method === 'POST' ? await readJson(req) : undefined;
      return handle({
        method: req.method ?? 'GET',
        path,
        body,
        authorization: req.headers.authorization,
        ip: req.socket.remoteAddress ?? '',
      });
    } catch (error) {
      const { status, code } = error instanceof HttpError ? error : new HttpError(500, 'UNEXPECTED');
      return { status, payload: { code } };
    }
  }

  return createServer((req, res) => {
    void respond(req).then(({ status, payload }) => {
      res.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      res.end(JSON.stringify(payload));
    });
  });
}
