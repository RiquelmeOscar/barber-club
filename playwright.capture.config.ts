import { defineConfig } from '@playwright/test';
import base from './playwright.config.ts';

// Before/after screenshots for design-system/assets/screenshots. Not a test: run it with
// SHOT=antes (or despues) pnpm exec playwright test -c playwright.capture.config.ts
export default defineConfig({ ...base, testMatch: '*.capture.ts', projects: [{ name: 'capture' }], fullyParallel: false, workers: 1 });
