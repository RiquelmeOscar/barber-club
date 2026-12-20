// Runs supabase/tests/*.sql (pgTAP) on PGlite. The same files work with `supabase test db`.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openDb, ROOT, type Db } from '../apps/local-api/src/db.ts';

const dir = resolve(ROOT, 'supabase/tests');
let db: Db;
beforeAll(async () => {
  db = await openDb();
}, 60_000);
afterAll(() => db.close());

describe('pgTAP', () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    it(file, async () => {
      let results;
      try {
        results = await db.exec(readFileSync(resolve(dir, file), 'utf8'));
      } catch (error) {
        await db.exec('rollback');
        throw error;
      }
      const lines = results
        .flatMap((r) => r.rows.flatMap((row) => Object.values(row as object)))
        .filter((v): v is string => typeof v === 'string')
        .flatMap((v) => v.split('\n'));
      expect(lines.filter((l) => /^(not ok|#)/.test(l))).toEqual([]);
      // The plan line is the last thing finish() prints: it proves the file ran to the end.
      const plan = Number(lines.find((l) => /^1\.\.\d+$/.test(l))?.slice(3));
      expect(lines.filter((l) => /^ok /.test(l))).toHaveLength(plan);
    }, 60_000);
  }
});
