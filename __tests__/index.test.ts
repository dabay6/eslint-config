import { describe, expect, test } from 'vitest';

import hsp, { withTypescript } from '@/index.ts';

describe('plugin index', () => {
  test('default export exposes all rules', () => {
    expect(Object.keys(hsp.rules!).sort()).toEqual(
      [
        'descriptive-generic-name',
        'dts-in-typings',
        'hook-naming',
        'named-hook-return-type',
        'no-children-prop',
        'no-inferred-type-from-private-schema',
        'no-inline-object-type',
        'no-jsx-ternary',
        'no-namespace',
        'no-relative-parent-import',
        'no-schema-outside-schema-file',
        'no-type-outside-type-file',
        'no-type-suffix-in-name',
        'no-union-member-comment',
        'one-type-per-type-file',
        'prefer-relative-import',
        'props-name-suffix',
        'require-jsdoc-internal',
        'require-jsdoc-public',
        'schema-file-in-schemas-folder',
        'schema-one-per-file',
        'type-file-in-types-folder',
      ].sort()
    );
  });

  test('configs.base is a getter that returns a config array', () => {
    expect(Array.isArray(hsp.configs.base)).toBe(true);
    expect(hsp.configs.base.length).toBeGreaterThan(0);
  });

  test('named factory exports are callable', () => {
    expect(typeof withTypescript).toBe('function');
  });

  test('configs.biomeCompat is a getter returning the biome-compat block', () => {
    const cfg = hsp.configs.biomeCompat;

    expect(Array.isArray(cfg)).toBe(true);

    const block = cfg.find((c) => {
      return c.name === 'hsp/biome-compat';
    });

    expect(block!.rules!['@stylistic/indent']).toBe('off');
  });

  test('configs.biomeCompat returns a fresh array on each access', () => {
    expect(hsp.configs.biomeCompat).not.toBe(hsp.configs.biomeCompat);
  });

  test('configs exposes named members (compile-time discoverability guard)', () => {
    // Runtime proxy for the type-level guarantee: the known keys exist.
    const keys = Object.keys(hsp.configs);

    expect(keys).toEqual(
      expect.arrayContaining([
        'base',
        'biomeCompat',
        'disableUnsafe',
        'ink',
        'preact',
        'react',
        'relaxTests',
        'tailwind',
        'typescript',
        'zod',
      ])
    );
  });

  test('configs.disableUnsafe is a getter turning the no-unsafe family off', () => {
    const block = hsp.configs.disableUnsafe.find((c) => {
      return c.name === 'hsp/disable-unsafe';
    });

    expect(block!.rules!['@typescript-eslint/no-unsafe-call']).toBe('off');
  });

  test('configs.disableUnsafe returns a fresh array on each access', () => {
    expect(hsp.configs.disableUnsafe).not.toBe(hsp.configs.disableUnsafe);
  });

  test('configs.relaxTests is a getter scoped to test globs turning noisy rules off', () => {
    const block = hsp.configs.relaxTests.find((c) => {
      return c.name === 'hsp/relax-tests';
    });

    expect(block!.rules!['id-length']).toBe('off');
  });

  test('configs.relaxTests returns a fresh array on each access', () => {
    expect(hsp.configs.relaxTests).not.toBe(hsp.configs.relaxTests);
  });

  test('exposes withInk and configs.ink', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withInk).toBe('function');
    expect(hsp.configs.ink.some((c) => { return c.rules?.['hsp/no-jsx-ternary'] === 'error' })).toBe(true);
  });

  test('exposes withPreact and configs.preact', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withPreact).toBe('function');
    expect(hsp.configs.preact.some((c) => { return c.name === 'hsp/testing-library-dom-tests-only' })).toBe(true);
  });

  test('exposes the architectural-boundaries factories', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withArchitecture).toBe('function');
    expect(typeof mod.withModularity).toBe('function');
    expect(typeof mod.HSP_ARCHITECTURE_LAYERS).toBe('object');
  });

  test('exposes the withWorkspace factory', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withWorkspace).toBe('function');
  });

  test('exposes withZod and configs.zod', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withZod).toBe('function');
    expect(hsp.configs.zod.some((c) => { return c.rules?.['zod/no-any-schema'] === 'error' })).toBe(true);
  });

  test('exposes a configs.html getter returning a fresh withHtml array', async () => {
    const plugin = (await import('@/index.ts')).default;
    const first = plugin.configs.html;

    expect(Array.isArray(first)).toBe(true);
    expect(
      first.some((c) => {
        return (c as { name?: string }).name === 'hsp/html';
      })
    ).toBe(true);
    expect(plugin.configs.html).not.toBe(first); // fresh per access
  });
});
