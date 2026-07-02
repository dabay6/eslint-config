import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withTypescript } from '@/typescript.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));
const SCRIPTS_ROOT = fileURLToPath(new URL('./fixtures/ts-scripts', import.meta.url));

describe('withTypescript', () => {
  test('wires the three hsp rules at error in a base (non-test) block', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const withHsp = cfg.find((c) => { return c.rules?.['hsp/no-exported-type-outside-type-file'] === 'error' });

    expect(withHsp).toBeTruthy();
    expect(withHsp!.rules!['hsp/no-inline-object-type']).toBe('error');
    expect(withHsp!.rules!['hsp/one-type-per-type-file']).toBe('error');
  });

  test('turns no-inline-object-type and no-exported-type-outside-type-file OFF in the tests block', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const testsBlock = cfg.find((c) => {
      const isTests = Array.isArray(c.files) && c.files.some((f) => { return String(f).includes('__tests__') });

      return isTests && c.rules?.['hsp/no-inline-object-type'] === 'off';
    });

    expect(testsBlock).toBeTruthy();
    expect(testsBlock!.rules!['hsp/no-exported-type-outside-type-file']).toBe('off');
  });

  test('registers the hsp plugin under the hsp namespace', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const pluginBlock = cfg.find((c) => { return c.plugins?.hsp });

    expect(pluginBlock).toBeTruthy();
  });

  test('wires the four new TS hygiene rules at error', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['hsp/no-type-suffix-in-name'] === 'error' });

    expect(block).toBeTruthy();
    expect(block!.rules!['hsp/dts-in-typings']).toBe('error');
    expect(block!.rules!['hsp/schema-one-per-file']).toBe('error');
    // named-hook-return-type lives in the TS block (not the .tsx-only React block)
    // so it also covers hooks declared in .hook.ts files.
    expect(block!.rules!['hsp/named-hook-return-type']).toBe('error');
  });

  test('wires descriptive-generic-name at error', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => {
      return c.rules?.['hsp/descriptive-generic-name'] === 'error';
    });

    expect(block).toBeDefined();
  });

  test('does not apply the type-aware TS parser to plain .mjs files', async () => {
    // A consumer with build scripts (e.g. scripts/*.mjs) that are not in the
    // tsconfig must not hit a "file was not found in any of the provided
    // project(s)" parse error: the TS parser + parserOptions.project block is
    // scoped to TS files, so .mjs falls through to the base JS config.
    const eslint = new ESLint({
      cwd: SCRIPTS_ROOT,
      // typescript-eslint's ConfigArray and @eslint/core's Config type are
      // structurally incompatible (see the note in src/typescript.ts); the cast
      // bridges them for the ESLint class constructor.
      overrideConfig: withTypescript({ tsconfigRootDir: SCRIPTS_ROOT }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    const results = await eslint.lintFiles(['scripts/tool.mjs']);

    expect(results).toHaveLength(1);

    const fatal = results[0].messages.filter((m) => { return m.fatal === true });

    expect(fatal).toEqual([]);
  });

  test('formatter "biome" disables formatter-owned stylistic rules', () => {
    const cfg = withTypescript({ formatter: 'biome', tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/quotes'] === 'off' })).toBe(true);
  });
});
