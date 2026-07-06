import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withTypescript } from '@/typescript.ts';

/**
 * Resolve severity codes for the five v3 HSP-convention rules in the preset.
 *
 * `calculateConfigForFile` only needs a path with the right extension — the
 * file need not exist. We use paths under `src/` (not under `__tests__/`) so
 * the `hsp/tests` override block is not triggered.
 */
const FIXTURES_ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));
/** Package root — used to build paths for non-test source files. */
const PKG_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Severity codes returned by ESLint.calculateConfigForFile: 2=error, 1=warn, 0=off. */
type ResolvedRules = Record<string, [number, ...unknown[]]>;

/** Cast the `any`-typed result of calculateConfigForFile to a usable shape. */
const getResolvedRules = async (eslint: ESLint, filePath: string): Promise<ResolvedRules> => {
  const cfg = (await eslint.calculateConfigForFile(filePath)) as {
    rules: ResolvedRules;
  };

  return cfg.rules;
};

describe('withTypescript preset severities', () => {
  test('resolves the five v3 HSP-convention rules at the correct severity for a source .ts file', async () => {
    const eslint = new ESLint({
      overrideConfig: withTypescript({
        tsconfigRootDir: FIXTURES_ROOT,
      }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });

    // A real file in src/ — outside __tests__ so the hsp/tests override does not fire.
    const r = await getResolvedRules(eslint, path.join(PKG_ROOT, 'src', 'plugin.ts'));

    // Severity codes: 2 = error, 1 = warn, 0 = off
    expect(r['hsp/no-inline-object-type']).toEqual([2]);
    expect(r['hsp/no-type-outside-type-file']).toEqual([2]);
    expect(r['hsp/no-relative-parent-import']).toEqual([2]);
    expect(r['hsp/require-jsdoc-public']).toEqual([2]);
    expect(r['hsp/require-jsdoc-internal']).toEqual([1]); // warn, not error
  });

  test('turns type-hygiene / JSDoc rules off in *.test.ts; no-relative-parent-import stays error', async () => {
    const eslint = new ESLint({
      overrideConfig: withTypescript({
        tsconfigRootDir: FIXTURES_ROOT,
      }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });

    // Hypothetical test file path (need not exist; extension drives glob matching).
    const r = await getResolvedRules(eslint, path.join(PKG_ROOT, 'src', 'foo.test.ts'));

    // The hsp/tests block turns these four off in test files:
    expect(r['hsp/no-inline-object-type']).toEqual([0]);
    expect(r['hsp/no-type-outside-type-file']).toEqual([0]);
    expect(r['hsp/require-jsdoc-public']).toEqual([0]);
    expect(r['hsp/require-jsdoc-internal']).toEqual([0]);
    // no-relative-parent-import is NOT in the tests-off block — stays error:
    expect(r['hsp/no-relative-parent-import']).toEqual([2]);
  });
});
