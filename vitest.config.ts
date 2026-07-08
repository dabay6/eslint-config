import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // 30s timeout: the boundary/preset behavior tests run real type-aware ESLint
  // (parserOptions.project builds a TS program), which can exceed the 5s default
  // under full-parallel load.
  test: { include: ['__tests__/**/*.test.ts'], testTimeout: 30_000 },
});
