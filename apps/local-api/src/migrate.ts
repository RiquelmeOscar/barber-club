// Applies the shim, the Supabase migrations and the seed, skipping what is already there.
// No Node imports: the public demo runs it inside the browser.
import type { PGliteInterface } from '@electric-sql/pglite';

export interface SqlSources {
  /** Stand-in for what Supabase provides (roles, auth schema). */
  shim: string;
  /** File name → SQL. Applied in name order. */
  migrations: Record<string, string>;
  seed: string;
  /** Examples added later. Applied once, also on databases that already had the seed. */
  seedAppointments: string;
}

export async function migrate(db: PGliteInterface, sources: SqlSources): Promise<void> {
  const { rows } = await db.query<{ ready: boolean }>(`select to_regclass('local.migrations') is not null as ready`);
  if (!rows[0]?.ready) await db.transaction(async (tx) => void (await tx.exec(sources.shim)));

  const done = new Set((await db.query<{ name: string }>('select name from local.migrations')).rows.map((r) => r.name));
  const apply = async (name: string, sql: string) => {
    if (done.has(name)) return;
    await db.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query('insert into local.migrations (name) values ($1)', [name]);
    });
  };
  for (const name of Object.keys(sources.migrations).sort()) await apply(name, sources.migrations[name]!);
  await apply('seed', sources.seed);
  await apply('seed-appointments', sources.seedAppointments);
}
