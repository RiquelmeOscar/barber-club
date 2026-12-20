// Recreates the local database from migrations and seed. Only touches .local/pgdata.
import { rmSync } from 'node:fs';
import { connect } from 'node:net';
import { DATA_DIR, openDb } from './db.ts';
import { PORT } from './port.ts';

const running = await new Promise<boolean>((done) => {
  const socket = connect(PORT, '127.0.0.1');
  socket.on('connect', () => (socket.destroy(), done(true)));
  socket.on('error', () => done(false));
});
if (running) {
  console.error('Stop "pnpm dev" first: the local database is in use.');
  process.exit(1);
}
rmSync(DATA_DIR, { recursive: true, force: true });
await (await openDb(DATA_DIR)).close();
console.log('Local database recreated with the test data.');
