import type { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withModularity } from '@/modularity.ts';
import { withTypescript } from '@/typescript.ts';

import { lintBoundaries, resolverProjectOf } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/mod-pkg', import.meta.url));

describe('withModularity structure', () => {
  test('orders types/typings elements before the generic module patterns (first-match)', () => {
    const cfg = withModularity({ rootDir: '/r' });
    const block = cfg.find((c) => { return c.name === 'dabay6/modularity' })!;
    const elements = block.settings!['boundaries/elements'] as Array<{ type: string }>;
    const order = elements.map((e) => { return e.type });

    expect(order.indexOf('typings')).toBeLessThan(order.indexOf('module'));
    expect(order.indexOf('types')).toBeLessThan(order.indexOf('module'));
    expect(order.indexOf('types-internal')).toBeLessThan(order.indexOf('module'));
  });
});

describe('withModularity tsconfigPath', () => {
  const root = fileURLToPath(new URL('./fixtures/arch-alias-references', import.meta.url));

  test('tsconfigPath reaches the block: the resolver project is the file named', () => {
    const cfg = withModularity({ rootDir: root, tsconfigPath: 'tsconfig.app.json' });

    expect(resolverProjectOf(cfg, 'dabay6/modularity')).toBe(path.join(root, 'tsconfig.app.json'));
  });

  test('a tsconfigPath that names no file throws an error that starts with the factory name', () => {
    expect(() => {
      return withModularity({ rootDir: root, tsconfigPath: 'tsconfig.missing.json' });
    }).toThrow(/^withModularity: .*tsconfig\.missing\.json/);
  });
});

const boundaryErrors = async (relPath: string) => {
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: ROOT }),
    ...withModularity({ rootDir: ROOT }),
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(ROOT, overrideConfig, relPath);
};

describe('withModularity behavior', () => {
  test('allows a module to import another module public root and shared types', async () => {
    expect(await boundaryErrors('src/orders/orders.ts')).toEqual([]);
  });

  test('disallows importing another module internals', async () => {
    expect((await boundaryErrors('src/orders/bad.ts')).length).toBeGreaterThan(0);
  });

  test('allows types -> types-internal but disallows types -> a module', async () => {
    expect(await boundaryErrors('src/types/order.type.ts')).toEqual([]);
    expect((await boundaryErrors('src/types/bad.type.ts')).length).toBeGreaterThan(0);
  });

  test('disallows importing from typings', async () => {
    expect((await boundaryErrors('src/orders/uses-typings.ts')).length).toBeGreaterThan(0);
  });
});
