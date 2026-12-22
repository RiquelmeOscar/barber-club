// Local Postgres (PGlite) with the real Supabase migrations plus a small shim.
import { PGlite } from '@electric-sql/pglite';
import { pgtap } from '@electric-sql/pglite-pgtap';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate, type SqlSources } from './migrate.ts';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '../../..');
export const DATA_DIR = resolve(ROOT, '.local/pgdata');
const MIGRATIONS = resolve(ROOT, 'supabase/migrations');

export type Db = PGlite;

export function readSources(): SqlSources {
  const read = (file: string) => readFileSync(file, 'utf8');
  const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql'));
  return {
    shim: read(resolve(here, '../sql/supabase-shim.sql')),
    migrations: Object.fromEntries(files.map((f) => [basename(f), read(resolve(MIGRATIONS, f))])),
    seed: read(resolve(ROOT, 'supabase/seed.sql')),
    seedAppointments: read(resolve(ROOT, 'supabase/seed-appointments.sql')),
  };
}

/** Opens the database and applies whatever is missing. Without a folder it lives in memory. */
export async function openDb(dataDir?: string, sources = readSources()): Promise<Db> {
  if (dataDir) mkdirSync(dirname(dataDir), { recursive: true });
  const db = new PGlite({ dataDir, extensions: { pgtap } });
  await migrate(db, sources);
  return db;
}
