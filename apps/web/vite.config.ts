import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `--mode demo` builds the public demo (GitHub Pages): the database runs in the browser and the
// app lives under /barber-club/. Its settings are in .env.demo.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  envDir: '../..',
  base: mode === 'demo' ? '/barber-club/' : '/',
  // PGlite loads its own WebAssembly: pre-bundling would break those paths.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  server: {
    // Loopback only: local sign-in has no password.
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true } },
  },
}));
