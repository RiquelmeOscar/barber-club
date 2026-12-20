// Public demo only: answers the same requests as the local API, inside the browser.
// Each visitor gets the sample data; whatever they change stays in their browser.
import { createHandler, type ApiRequest, type ApiResponse } from '@barber/local-api/handler';
import { PGliteWorker } from '@electric-sql/pglite/worker';

let ready: Promise<ReturnType<typeof createHandler>> | undefined;

function start() {
  const tab = new Worker(new URL('./demo-worker.ts', import.meta.url), { type: 'module' });
  return PGliteWorker.create(tab).then((db) => createHandler(db, { salt: 'public-demo' }));
}

export async function demoRequest(request: ApiRequest): Promise<ApiResponse> {
  ready ??= start().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return (await ready)(request);
}
