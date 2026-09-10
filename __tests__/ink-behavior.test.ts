import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withInk } from '@/ink.ts';

import { lintFixture } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ink-app', import.meta.url));

const lint = async (relPath: string) => {
  return lintFixture(ROOT, withInk({ tsconfigRootDir: ROOT }) as ESLint.Options['overrideConfig'], relPath);
};

describe('withInk behavior', () => {
  test('parses JSX and does not flag a non-ternary component', async () => {
    const messages = await lint('src/ok.tsx');

    expect(messages.filter((m) => { return m.fatal })).toEqual([]);
    expect(messages.filter((m) => { return m.ruleId === 'dabay6/no-jsx-ternary' })).toEqual([]);
  });

  test('flags a JSX ternary via dabay6/no-jsx-ternary', async () => {
    const messages = await lint('src/bad.tsx');

    expect(messages.filter((m) => { return m.ruleId === 'dabay6/no-jsx-ternary' }).length).toBeGreaterThan(0);
  });

  test('loads without a fatal config error on a test file (inherited react-refresh off is tolerated)', async () => {
    const messages = await lint('src/app.test.tsx');

    expect(messages.filter((m) => { return m.fatal })).toEqual([]);
  });
});
