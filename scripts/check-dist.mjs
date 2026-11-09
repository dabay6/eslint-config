/**
 * Checks the built package (BLD-3): the root default export, every plugin the
 * `typescript` preset registers, and the `/plugin` export are one object, and
 * importing only `/plugin` does not load the presets. Run after `npm run build`.
 * Both entries are imported by package name, through `package.json` `exports`,
 * so a missing `dist` or a broken exports map fails the import.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import dabay6, { withTypescript } from '@dabay6/eslint-config';
import rulesOnly from '@dabay6/eslint-config/plugin';

assert.equal(rulesOnly, dabay6, 'the /plugin export must be the same object as the root default export');

/** Every plugin object the `typescript` preset registers under `dabay6`. */
const registered = withTypescript()
  .map((block) => {
    return block.plugins?.dabay6;
  })
  .filter((plugin) => {
    return plugin !== undefined;
  });

assert.ok(registered.length > 0, 'the typescript preset must register the dabay6 plugin');
for (const plugin of registered) {
  assert.equal(plugin, dabay6, 'every preset must register the root default export');
}

/** Module source for a fresh process that imports only `/plugin` and reports whether `configs` is present. */
const ISOLATED_IMPORT = [
  'const { default: plugin } = await import("@dabay6/eslint-config/plugin");',
  'process.stdout.write(String("configs" in plugin));',
].join('\n');

/** `'true'` or `'false'`: whether `configs` exists when nothing but `/plugin` was imported. */
const isolatedHasConfigs = execFileSync(process.execPath, ['--input-type=module', '--eval', ISOLATED_IMPORT], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  encoding: 'utf8',
});

assert.equal(isolatedHasConfigs, 'false', 'importing only /plugin must not load the presets');

/** Where tsup writes the built package. */
const DIST_DIR = fileURLToPath(new URL('../dist', import.meta.url));

/** Every file in `dist` as one text, so a legal comment is found whichever chunk esbuild put it in. */
const distText = readdirSync(DIST_DIR, { recursive: true })
  .map((file) => {
    return join(DIST_DIR, String(file));
  })
  .filter((file) => {
    return statSync(file).isFile();
  })
  .map((file) => {
    return readFileSync(file, 'utf8');
  })
  .join('\n');

/** The rules ported from eslint-plugin-antfu, each under its own legal comment (IMP-5). */
const PORTED_RULES = ['no-import-dist', 'no-import-node-modules-by-path'];

/** The copyright line each legal comment carries. */
const ANTFU_COPYRIGHT = 'Copyright (c) 2021-PRESENT Anthony Fu';

for (const rule of PORTED_RULES) {
  assert.ok(
    distText.includes(`dabay6/${rule} is ported from the ${rule} rule of eslint-plugin-antfu`),
    `dist must keep the legal comment of ${rule}`
  );
}

assert.ok(
  distText.split(ANTFU_COPYRIGHT).length - 1 >= PORTED_RULES.length,
  'dist must keep the eslint-plugin-antfu copyright line in each legal comment'
);

process.stdout.write('dist check passed\n');
