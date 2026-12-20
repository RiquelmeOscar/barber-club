// Local Postgres (PGlite) with the real Supabase migrations plus a small shim.
import { PGlite } from '@electric-sql/pglite';
import { pgtap } from '@electric-sql/pglite-pgtap';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '../../..');
export const DATA_DIR = resolve(ROOT, '.local/pgdata');
const MIGRATIONS = resolve(ROOT, 'supabase/migrations');

export type Db = PGlite;

/** Opens the database and applies whatever is missing. Without a folder it lives in memory. */
export async function openDb(dataDir?: string): Promise<Db> {
  if (dataDir) mkdirSync(dirname(dataDir), { recursive: true });
  const db = new PGlite({ dataDir, extensions: { pgtap } });

  const { rows } = await db.query<{ ready: boolean }>(
    `select to_regclass('local.migrations') is not null as ready`,
  );
  if (!rows[0]?.ready) {
    const shim = readFileSync(resolve(here, '../sql/supabase-shim.sql'), 'utf8');
    await db.transaction(async (tx) => void (await tx.exec(shim)));
  }
  const done = new Set(
    (await db.query<{ name: string }>('select name from local.migrations')).rows.map((r) => r.name),
  );
  const apply = async (name: string, file: string) => {
    if (done.has(name)) return;
    await db.transaction(async (tx) => {
      await tx.exec(readFileSync(file, 'utf8'));
      await tx.query('insert into local.migrations (name) values ($1)', [name]);
    });
  };
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    await apply(name, resolve(MIGRATIONS, name));
  }
  await apply('seed', resolve(ROOT, 'supabase/seed.sql'));
  return db;
}
