import { defineConfig } from 'tsup';

export default defineConfig({
  clean: true,
  dts: true,
  // Two entries, one shared chunk: tsup splits ESM builds by default, so the
  // dabay6 plugin object is defined once and both entries import it.
  entry: ['src/index.ts', 'src/plugin.ts'],
  format: ['esm'],
  target: 'node20',
});
