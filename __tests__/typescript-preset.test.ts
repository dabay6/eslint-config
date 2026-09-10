import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withTypescript } from '@/typescript.ts';

/**
 * Resolve severity codes for the dabay6-convention rules wired into the preset.
 *
 * `calculateConfigForFile` only needs a path with the right extension — the
 * file need not exist. We use paths under `src/` (not under `__tests__/`) so
 * the `dabay6/tests` override block is not triggered.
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
  test('resolves the five v3 dabay6-convention rules at the correct severity for a source .ts file', async () => {
    const eslint = new ESLint({
      overrideConfig: withTypescript({
        tsconfigRootDir: FIXTURES_ROOT,
      }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });

    // A real file in src/ — outside __tests__ so the dabay6/tests override does not fire.
    const r = await getResolvedRules(eslint, path.join(PKG_ROOT, 'src', 'plugin.ts'));

    // Severity codes: 2 = error, 1 = warn, 0 = off
    expect(r['dabay6/hook-naming']).toEqual([2]);
    expect(r['dabay6/no-inferred-type-from-private-schema']).toEqual([2]);
    expect(r['dabay6/no-inline-object-type']).toEqual([2]);
    expect(r['dabay6/no-type-outside-type-file']).toEqual([2]);
    expect(r['dabay6/no-relative-parent-import']).toEqual([2]);
    expect(r['dabay6/no-schema-outside-schema-file']).toEqual([2]);
    expect(r['dabay6/require-jsdoc-public']).toEqual([2]);
    expect(r['dabay6/require-jsdoc-internal']).toEqual([1]); // warn, not error
    expect(r['dabay6/type-file-in-types-folder']).toEqual([2]);
    expect(r['dabay6/schema-file-in-schemas-folder']).toEqual([2]);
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

    // The dabay6/tests block turns these off in test files:
    expect(r['dabay6/no-inferred-type-from-private-schema']).toEqual([0]);
    expect(r['dabay6/no-inline-object-type']).toEqual([0]);
    expect(r['dabay6/no-schema-outside-schema-file']).toEqual([0]);
    expect(r['dabay6/no-type-outside-type-file']).toEqual([0]);
    expect(r['dabay6/require-jsdoc-public']).toEqual([0]);
    expect(r['dabay6/require-jsdoc-internal']).toEqual([0]);
    // no-relative-parent-import is NOT in the tests-off block — stays error:
    expect(r['dabay6/no-relative-parent-import']).toEqual([2]);
  });

  test('wires @typescript-eslint/naming-convention with typeLike/enumMember/variable selectors', async () => {
    const eslint = new ESLint({
      overrideConfig: withTypescript({ tsconfigRootDir: FIXTURES_ROOT }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    const r = await getResolvedRules(eslint, path.join(PKG_ROOT, 'src', 'plugin.ts'));
    const nc = r['@typescript-eslint/naming-convention'];

    expect(nc[0]).toBe(2); // error
    const selectors = (nc.slice(1) as Array<{ selector: string }>).map((s) => { return s.selector });

    expect(selectors).toContain('typeLike');
    expect(selectors).toContain('enumMember');
    expect(selectors).toContain('variable');
  });
});

describe('withTypescript project overrides (#31)', () => {
  test('testFiles.project emits an dabay6/tsproject-tests block over the test globs', () => {
    const cfg = withTypescript({ testFiles: { project: 'tsconfig.spec.json' }, tsconfigRootDir: FIXTURES_ROOT });
    const block = cfg.find((c) => { return c.name === 'dabay6/tsproject-tests' }) as {
      files?: string[];
      languageOptions?: { parserOptions?: { project?: string } };
    };

    expect(block).toBeTruthy();
    expect(block.languageOptions?.parserOptions?.project).toBe('tsconfig.spec.json');
    expect(block.files).toContain('**/*.test.{ts,tsx}');
  });

  test('each projectOverrides entry emits an dabay6/tsproject-override-<i> block', () => {
    const cfg = withTypescript({
      projectOverrides: [{ files: ['vite-plugins/**/*.ts'], project: 'tsconfig.node.json' }],
      tsconfigRootDir: FIXTURES_ROOT,
    });
    const block = cfg.find((c) => { return c.name === 'dabay6/tsproject-override-0' }) as {
      files?: string[];
      languageOptions?: { parserOptions?: { project?: string } };
    };

    expect(block).toBeTruthy();
    expect(block.files).toEqual(['vite-plugins/**/*.ts']);
    expect(block.languageOptions?.parserOptions?.project).toBe('tsconfig.node.json');
  });

  test('override blocks come after the dabay6/tests block and before dabay6/overrides', () => {
    const cfg = withTypescript({
      overrides: { 'id-length': 'off' },
      projectOverrides: [{ files: ['x/**/*.ts'], project: 'tsconfig.x.json' }],
      testFiles: { project: 'tsconfig.spec.json' },
      tsconfigRootDir: FIXTURES_ROOT,
    });
    const idx = (name: string) => { return cfg.findIndex((c) => { return c.name === name }) };

    expect(idx('dabay6/tests')).toBeLessThan(idx('dabay6/tsproject-tests'));
    expect(idx('dabay6/tsproject-tests')).toBeLessThan(idx('dabay6/tsproject-override-0'));
    expect(idx('dabay6/tsproject-override-0')).toBeLessThan(idx('dabay6/overrides'));
  });

  test('no override blocks when neither option is passed', () => {
    const cfg = withTypescript({ tsconfigRootDir: FIXTURES_ROOT });

    expect(cfg.some((c) => { return c.name === 'dabay6/tsproject-tests' })).toBe(false);
    expect(cfg.some((c) => { return String(c.name).startsWith('dabay6/tsproject-override') })).toBe(false);
  });
});
