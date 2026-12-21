import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against the demo build: the database lives in the browser (IndexedDB), so
// every test starts from the sample data and never touches the local database.
const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Each page boots its own database in WebAssembly: more parallel pages run out of memory.
  workers: 3,
  // The demo boots its database inside the browser: the first screen can take a few seconds.
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  // Now and then a page with the in-browser database crashes under load (it never reproduced alone,
  // 16 runs in a row). One retry; the list reporter still marks those tests as flaky.
  retries: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/barber-club/`,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `pnpm --filter @barber/web build:demo && pnpm --filter @barber/web exec vite preview --mode demo --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/barber-club/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
