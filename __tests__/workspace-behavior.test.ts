import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withTypescript } from '@/typescript.ts';
import { withWorkspace } from '@/workspace.ts';

import { lintBoundaries, lintFixture } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/workspace', import.meta.url));

const overrideConfig = [
  ...withTypescript({ tsconfigRootDir: ROOT }),
  ...withWorkspace({
    crossCutting: ['test-utils'],
    graph: {
      core: ['types'],
      shell: { canImport: ['core'], path: 'apps/*' },
      'test-utils': ['core', 'types'],
      types: [],
      ui: ['core', 'types'],
    },
    packagesRoot: 'packages',
    rootDir: ROOT,
    scope: '@fix',
  }),
] as ESLint.Options['overrideConfig'];

/** `boundaries/*` messages for `relPath`, using the real `withWorkspace` config over the fixture. */
const boundaryErrors = async (relPath: string) => {
  return lintBoundaries(ROOT, overrideConfig, relPath);
};

/** `no-restricted-imports` messages for `relPath` (the part-B public-API companion block). */
const restrictedImportErrors = async (relPath: string) => {
  const messages = await lintFixture(ROOT, overrideConfig, relPath);

  return messages.filter((m) => {
    return m.ruleId === 'no-restricted-imports';
  });
};

describe('withWorkspace behavior: real ESLint over the fixture monorepo', () => {
  test('flags the forbidden cross-package direction (core -> ui)', async () => {
    expect((await boundaryErrors('packages/core/bad.ts')).length).toBeGreaterThan(0);
  });

  test('allows the permitted cross-package directions (ui -> core, ui -> types)', async () => {
    expect(await boundaryErrors('packages/ui/index.ts')).toEqual([]);
  });

  test('allows importing the cross-cutting package from a non-cross-cutting package', async () => {
    expect(await boundaryErrors('packages/core/uses-test-utils.ts')).toEqual([]);
  });

  test('flags a deep import into another package\'s internal path', async () => {
    expect((await restrictedImportErrors('packages/ui/deep.ts')).length).toBeGreaterThan(0);
  });

  test('allows importing a workspace package by its public entry', async () => {
    expect(await restrictedImportErrors('packages/ui/index.ts')).toEqual([]);
  });

  test('flags a forbidden import from a `path`-override package (apps/shell -> ui)', async () => {
    expect((await boundaryErrors('apps/shell/bad.ts')).length).toBeGreaterThan(0);
  });

  test('allows a permitted import from a `path`-override package (apps/shell -> core)', async () => {
    expect(await boundaryErrors('apps/shell/index.ts')).toEqual([]);
  });
});
