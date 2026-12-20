import { createApp } from './app.ts';
import { DATA_DIR, openDb } from './db.ts';
import { PORT } from './port.ts';

const db = await openDb(DATA_DIR);
await db.query('select public.purge_lookup_attempts()');

const server = createApp(db);
server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `[local-api] port ${PORT} is busy: is Barber Club already running?`
      : `[local-api] ${error.message}`,
  );
  process.exit(1);
});
// Loopback only: local sign-in has no password.
server.listen(PORT, '127.0.0.1', () => console.log(`[local-api] ready on http://127.0.0.1:${PORT}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => void db.close().finally(() => process.exit(0)));
}
