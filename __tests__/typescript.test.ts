import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { NO_UNSAFE_RULES } from '@/no-unsafe.ts';
import { withTypescript } from '@/typescript.ts';

import { expectFinalOverridesBlock, expectFormatterStylisticOff } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));
const SCRIPTS_ROOT = fileURLToPath(new URL('./fixtures/ts-scripts', import.meta.url));
const EXACT_ALIAS_ROOT = fileURLToPath(new URL('./fixtures/ts-exact-alias', import.meta.url));

describe('withTypescript', () => {
  test('wires the three dabay6 rules at error in a base (non-test) block', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const withDabay6 = cfg.find((c) => { return c.rules?.['dabay6/no-type-outside-type-file'] === 'error' });

    expect(withDabay6).toBeTruthy();
    expect(withDabay6!.rules!['dabay6/no-inline-object-type']).toBe('error');
    expect(withDabay6!.rules!['dabay6/one-type-per-type-file']).toBe('error');
  });

  test('turns no-inline-object-type and no-type-outside-type-file OFF in the tests block', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const testsBlock = cfg.find((c) => {
      const isTests = Array.isArray(c.files) && c.files.some((f) => { return String(f).includes('__tests__') });

      return isTests && c.rules?.['dabay6/no-inline-object-type'] === 'off';
    });

    expect(testsBlock).toBeTruthy();
    expect(testsBlock!.rules!['dabay6/no-type-outside-type-file']).toBe('off');
  });

  test('registers the dabay6 plugin under the dabay6 namespace', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const pluginBlock = cfg.find((c) => { return c.plugins?.dabay6 });

    expect(pluginBlock).toBeTruthy();
  });

  test('wires the four new TS hygiene rules at error', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['dabay6/no-type-suffix-in-name'] === 'error' });

    expect(block).toBeTruthy();
    expect(block!.rules!['dabay6/dts-in-typings']).toBe('error');
    expect(block!.rules!['dabay6/schema-one-per-file']).toBe('error');
    // named-hook-return-type lives in the TS block (not the .tsx-only React block)
    // so it also covers hooks declared in .hook.ts files.
    expect(block!.rules!['dabay6/named-hook-return-type']).toBe('error');
  });

  test('wires descriptive-generic-name at error', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => {
      return c.rules?.['dabay6/descriptive-generic-name'] === 'error';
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
    expectFormatterStylisticOff(withTypescript({ formatter: 'biome', tsconfigRootDir: ROOT }));
  });

  test('overrides is the final block in withTypescript (owned once, last-wins)', () => {
    const cfg = withTypescript({ overrides: { 'id-length': 'off' }, tsconfigRootDir: ROOT });

    // expectFinalOverridesBlock also asserts exactly one dabay6/overrides block, so
    // the inner withBase call must not re-append its own — withTypescript owns it.
    expectFinalOverridesBlock(cfg, 'id-length', 'off');
  });

  test('unsafe:false disables the no-unsafe-* family', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT, unsafe: false });
    const offAll = NO_UNSAFE_RULES.every((rule) => {
      return cfg.some((c) => { return c.rules?.[rule] === 'off' });
    });

    expect(offAll).toBe(true);
  });

  test('unsafe defaults to on (no dabay6/no-unsafe-off block)', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.name === 'dabay6/no-unsafe-off' })).toBe(false);
  });

  test('enforces the tier-1 stock TS convention rules', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.name === 'dabay6/typescript' });

    expect(block!.rules!['@typescript-eslint/consistent-type-imports']).toBe('error');
    expect(block!.rules!['@typescript-eslint/prefer-enum-initializers']).toBe('error');

    const literalEnum = block!.rules!['@typescript-eslint/prefer-literal-enum-member'] as [string, unknown];

    expect(literalEnum[0]).toBe('error');
  });

  test('overrides can re-enable a rule the unsafe flag turned off (overrides wins last)', () => {
    const cfg = withTypescript({
      overrides: { '@typescript-eslint/no-unsafe-call': 'error' },
      tsconfigRootDir: ROOT,
      unsafe: false,
    });

    expectFinalOverridesBlock(cfg, '@typescript-eslint/no-unsafe-call', 'error');
  });

  test('testFiles extends the dabay6/tests block globs and off-rules', () => {
    const cfg = withTypescript({ testFiles: { globs: ['**/*.spec.ts'], off: ['no-console'] }, tsconfigRootDir: ROOT });
    const testsBlock = cfg.find((c) => { return c.name === 'dabay6/tests' });

    expect(testsBlock!.files).toEqual(expect.arrayContaining(['**/*.spec.ts']));
    // Default globs are preserved alongside the extra ones.
    expect(testsBlock!.files).toEqual(expect.arrayContaining(['**/*.test.{ts,tsx}']));
    expect(testsBlock!.rules!['no-console']).toBe('off');
    // Default test off-rules are preserved alongside the extra ones.
    expect(testsBlock!.rules!['id-length']).toBe('off');
  });

  test('without testFiles, the dabay6/tests block keeps the default globs', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const testsBlock = cfg.find((c) => { return c.name === 'dabay6/tests' });

    expect(testsBlock!.files).toEqual(['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}', '**/*.e2e.{ts,tsx}']);
  });
});

describe('withTypescript internalPattern derivation from tsconfig paths', () => {
  /** Derived `internalPattern` list for the tsconfig at `root`. */
  const patternsFor = (root: string) => {
    const cfg = withTypescript({ tsconfigRootDir: root });
    const block = cfg.find((c) => { return c.rules?.['perfectionist/sort-imports'] });
    const [, options] = block!.rules!['perfectionist/sort-imports'] as [string, { internalPattern: string[] }];

    return options.internalPattern;
  };

  /** True when at least one derived pattern classifies `specifier` as internal. */
  const matchesInternal = (root: string, specifier: string) => {
    return patternsFor(root).some((pattern) => { return new RegExp(pattern).test(specifier) });
  };

  test('an exact (non-glob) paths key matches its own specifier', () => {
    expect(matchesInternal(EXACT_ALIAS_ROOT, 'index.js')).toBe(true);
  });

  test('a glob paths key still matches a specifier beneath it', () => {
    expect(matchesInternal(EXACT_ALIAS_ROOT, 'lib/foo.js')).toBe(true);
    expect(matchesInternal(EXACT_ALIAS_ROOT, '@scope/core/lib/foo.js')).toBe(true);
  });

  test('a glob paths key does not match its own bare prefix', () => {
    expect(matchesInternal(EXACT_ALIAS_ROOT, 'lib/')).toBe(false);
  });

  test('dots in a paths key are escaped, not treated as any-character', () => {
    // Over-matching guard: an unescaped `.` in `^index.js.+` swallows these.
    expect(matchesInternal(EXACT_ALIAS_ROOT, 'indexXjsY')).toBe(false);
    // Anchoring alone is not enough — `^index.js$` would still match this.
    expect(matchesInternal(EXACT_ALIAS_ROOT, 'indexXjs')).toBe(false);
  });

  test('an unrelated external specifier is not classified internal', () => {
    expect(matchesInternal(EXACT_ALIAS_ROOT, 'vitest')).toBe(false);
  });
});
