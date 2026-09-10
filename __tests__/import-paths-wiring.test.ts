import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';
import { withTypescript } from '@/typescript.ts';

const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));

/** Shape of the flat-config blocks these assertions reach into. */
type ConfigBlock = { files?: string[]; name?: string; rules?: Record<string, unknown> };

/** Severity codes returned by ESLint.calculateConfigForFile: 2=error, 1=warn, 0=off. */
type ResolvedRules = Record<string, [number, ...unknown[]]>;

/** The single `dabay6/import-paths` block of a built config. */
const importPathsBlock = (cfg: unknown): ConfigBlock => {
  const blocks = (cfg as ConfigBlock[]).filter((block) => {
    return block.name === 'dabay6/import-paths';
  });

  expect(blocks).toHaveLength(1);

  return blocks[0];
};

/** Resolve the rules ESLint applies to `filePath`, with `rootDir` as the config base path. */
const resolvedRules = async (cfg: unknown, rootDir: string, filePath: string): Promise<ResolvedRules> => {
  const eslint = new ESLint({
    cwd: rootDir,
    overrideConfig: cfg as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const resolved = (await eslint.calculateConfigForFile(filePath)) as { rules: ResolvedRules };

  return resolved.rules;
};

describe('dabay6/import-paths block', () => {
  test('defaults to every src directory below the config file', () => {
    const block = importPathsBlock(withBase({ tsconfigRootDir: path.join(FIXTURES, 'alias-ts') }));

    expect(block.files).toEqual(['**/src/**']);
  });

  test('wires prefer-relative-import at error with the resolved alias map', () => {
    const block = importPathsBlock(withBase({ tsconfigRootDir: path.join(FIXTURES, 'alias-ts') }));
    const [severity, options] = block.rules!['dabay6/prefer-relative-import'] as [string, Record<string, unknown>];

    expect(severity).toBe('error');
    expect((options.aliases as Record<string, string[]>)['@feat/*']).toHaveLength(1);
    expect(options.rootDir).toBe(path.join(FIXTURES, 'alias-ts').split(path.sep).join('/'));
  });

  test('wires no-relative-parent-import at error when the project has an alias mechanism', () => {
    const block = importPathsBlock(withBase({ tsconfigRootDir: path.join(FIXTURES, 'alias-ts') }));

    expect(block.rules!['dabay6/no-relative-parent-import']).toBe('error');
  });

  test('omits no-relative-parent-import when the project has no alias mechanism', () => {
    const block = importPathsBlock(withBase({ tsconfigRootDir: path.join(FIXTURES, 'alias-none') }));

    expect(block.rules!['dabay6/no-relative-parent-import']).toBeUndefined();
    expect(block.rules!['dabay6/prefer-relative-import']).toBeDefined();
  });

  test('importPaths.files overrides the default scope', () => {
    const block = importPathsBlock(
      withBase({ importPaths: { files: ['lib/**', 'tools/**'] }, tsconfigRootDir: path.join(FIXTURES, 'alias-ts') })
    );

    expect(block.files).toEqual(['lib/**', 'tools/**']);
  });

  test('sits before the final dabay6/overrides block so consumer overrides still win', () => {
    const cfg = withBase({
      overrides: { 'dabay6/prefer-relative-import': 'off' },
      tsconfigRootDir: path.join(FIXTURES, 'alias-ts'),
    }) as ConfigBlock[];
    const scoped = cfg.findIndex((block) => {
      return block.name === 'dabay6/import-paths';
    });

    expect(cfg.at(-1)!.name).toBe('dabay6/overrides');
    expect(scoped).toBeGreaterThanOrEqual(0);
    expect(scoped).toBeLessThan(cfg.length - 1);
  });

  test('withTypescript forwards tsconfigRootDir and importPaths down to withBase', () => {
    const block = importPathsBlock(
      withTypescript({ importPaths: { files: ['app/**'] }, tsconfigRootDir: path.join(FIXTURES, 'alias-ts') })
    );

    expect(block.files).toEqual(['app/**']);
    expect(block.rules!['dabay6/prefer-relative-import']).toBeDefined();
  });
});

describe('dabay6/import-paths resolution', () => {
  const ROOT = path.join(FIXTURES, 'relative-import-app');

  test('applies to a JavaScript file in a nested src directory', async () => {
    const cfg = withBase({ tsconfigRootDir: ROOT });
    const rules = await resolvedRules(cfg, ROOT, path.join(ROOT, 'src/utilities/helper.js'));

    expect(rules['dabay6/prefer-relative-import'][0]).toBe(2);
    expect(rules['dabay6/no-relative-parent-import'][0]).toBe(2);
  });

  test('applies to a file directly under a root-level src directory', async () => {
    const rules = await resolvedRules(withBase({ tsconfigRootDir: ROOT }), ROOT, path.join(ROOT, 'src/index.js'));

    expect(rules['dabay6/prefer-relative-import'][0]).toBe(2);
  });

  test('does not apply outside a src directory', async () => {
    const rules = await resolvedRules(withBase({ tsconfigRootDir: ROOT }), ROOT, path.join(ROOT, 'scripts/build.mjs'));

    expect(rules['dabay6/prefer-relative-import']).toBeUndefined();
    expect(rules['dabay6/no-relative-parent-import']).toBeUndefined();
  });

  test('resolves the dabay6 plugin for a TypeScript src file under the typescript preset', async () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const rules = await resolvedRules(cfg, ROOT, path.join(ROOT, 'src/utilities/index.ts'));

    expect(rules['dabay6/prefer-relative-import'][0]).toBe(2);
  });

  test('the src scope never pulls an otherwise-unlinted file type into the lint set', async () => {
    // `**/src/**` ends in `/**`, so ESLint treats it as subdirectory-wide: it
    // scopes rules onto files another block already matches, and never makes a
    // file linted on its own.
    const config: unknown = await new ESLint({
      cwd: ROOT,
      overrideConfig: withBase({ tsconfigRootDir: ROOT }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    }).calculateConfigForFile(path.join(ROOT, 'src/utilities/index.ts'));

    expect(config).toBeUndefined();
  });
});

describe('alias-less project: the typescript preset still covers TypeScript files', () => {
  const ROOT = path.join(FIXTURES, 'alias-ts-nopaths');

  test('withBase omits no-relative-parent-import from the scoped block', () => {
    const block = importPathsBlock(withTypescript({ tsconfigRootDir: ROOT }));

    expect(block.rules!['dabay6/no-relative-parent-import']).toBeUndefined();
    expect(block.rules!['dabay6/prefer-relative-import']).toBeDefined();
  });

  test('but a TypeScript file still resolves it at error, from the typescript preset', async () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const rules = await resolvedRules(cfg, ROOT, path.join(ROOT, 'src/index.ts'));

    expect(rules['dabay6/no-relative-parent-import'][0]).toBe(2);
    expect(rules['dabay6/prefer-relative-import'][0]).toBe(2);
  });

  test('while a JavaScript file in the same project does not get it at all', async () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const rules = await resolvedRules(cfg, ROOT, path.join(ROOT, 'src/helper.js'));

    expect(rules['dabay6/no-relative-parent-import']).toBeUndefined();
    expect(rules['dabay6/prefer-relative-import'][0]).toBe(2);
  });
});
