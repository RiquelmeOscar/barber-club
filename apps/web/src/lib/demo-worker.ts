// Public demo only. Owns the browser database so several tabs share it: PGliteWorker elects one
// tab to run it and the others talk to that one.
import { migrate } from '@barber/local-api/migrate';
import { PGlite } from '@electric-sql/pglite';
import { worker } from '@electric-sql/pglite/worker';
import shim from '../../../local-api/sql/supabase-shim.sql?raw';
import seed from '../../../../supabase/seed.sql?raw';
import seedAppointments from '../../../../supabase/seed-appointments.sql?raw';

const files = import.meta.glob<string>('../../../../supabase/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const migrations = Object.fromEntries(Object.entries(files).map(([path, sql]) => [path.split('/').pop()!, sql]));

const DEMO_DATABASE = 'idb://barber-club-demo';

void worker({
  async init() {
    const db = new PGlite(DEMO_DATABASE);
    await migrate(db, { shim, migrations, seed, seedAppointments });
    await db.query('select public.purge_lookup_attempts()');
    return db;
  },
});
