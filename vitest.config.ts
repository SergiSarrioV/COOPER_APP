import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

/**
 * Vitest covers ONLY the pure TypeScript in src/core and src/utils, plus the
 * pure transforms of the config plugins in plugins/ (no React,
 * no Expo), so no jsdom/babel setup is needed. UI/component testing, if it
 * ever arrives, will be a separate setup (jest-expo).
 */
export default defineConfig({
  test: {
    include: ['src/core/**/*.test.ts', 'src/utils/**/*.test.ts', 'plugins/**/*.test.ts'],
    environment: 'node',
  },
  // Mirror the app's `@/*` → `./src/*` path alias (tsconfig) so pure-TS modules
  // that use it — e.g. src/utils/money.ts → '@/core/currency' — are testable.
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
