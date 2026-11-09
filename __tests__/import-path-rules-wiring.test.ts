import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';
import { dabay6Plugin } from '@/plugin.ts';
import { withTypescript } from '@/typescript.ts';

/** Package root: ESLint's working directory, and the base of every probe path. */
const PKG_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/** A project with a `tsconfig.json` and no path alias. */
const NO_ALIAS_ROOT = fileURLToPath(new URL('./fixtures/alias-ts-nopaths', import.meta.url));

/** The two import-path rules. */
const RULES = ['no-import-dist', 'no-import-node-modules-by-path'];

/** What `calculateConfigForFile` resolves for one file, as far as this test reads it. */
type ResolvedConfig = { rules?: Record<string, unknown[]> };

/**
 * The severity a config gives a rule for a file.
 *
 * @param config - The config array
 * @param file - The file's path from the package root
 * @param rule - The rule's name, without the `dabay6/` prefix
 * @returns The numeric severity, or undefined when the rule is not set
 */
const severityOf = async (config: unknown, file: string, rule: string): Promise<unknown> => {
  const engine = new ESLint({
    cwd: PKG_ROOT,
    overrideConfig: config as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const resolved = (await engine.calculateConfigForFile(path.join(PKG_ROOT, file))) as ResolvedConfig | undefined;

  return resolved?.rules?.[`dabay6/${rule}`]?.[0];
};

describe('import-path rules wiring (IMP-4)', () => {
  test.each(RULES)('%s is registered in the dabay6 plugin', (rule) => {
    expect(dabay6Plugin.rules[rule]).toBeDefined();
  });

  test.each(RULES)('%s is on at error for JavaScript files in withBase, inside and outside src', async (rule) => {
    const config = withBase({ tsconfigRootDir: NO_ALIAS_ROOT });

    expect(await severityOf(config, 'src/x.js', rule)).toBe(2);
    expect(await severityOf(config, 'scripts/x.mjs', rule)).toBe(2);
    expect(await severityOf(config, 'x.cjs', rule)).toBe(2);
  });

  test.each(RULES)('%s is on at error for TypeScript files, test files included, in withTypescript', async (rule) => {
    const config = withTypescript({ tsconfigRootDir: NO_ALIAS_ROOT });

    expect(await severityOf(config, 'src/x.ts', rule)).toBe(2);
    expect(await severityOf(config, 'src/__tests__/x.test.ts', rule)).toBe(2);
  });

  test('spaced-comment accepts a /*! legal comment (IMP-5)', () => {
    const block = withBase({ tsconfigRootDir: NO_ALIAS_ROOT }).find((config) => {
      return config.name === 'enterprise/base';
    });

    expect(block?.rules?.['@stylistic/spaced-comment']).toEqual(['error', 'always', { markers: ['/', '!'] }]);
  });
});
