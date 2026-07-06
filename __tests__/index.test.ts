import { describe, expect, test } from 'vitest';

import hsp, { withTypescript } from '@/index.ts';

describe('plugin index', () => {
  test('default export exposes all rules', () => {
    expect(Object.keys(hsp.rules!).sort()).toEqual(
      [
        'descriptive-generic-name',
        'dts-in-typings',
        'named-hook-return-type',
        'no-inline-object-type',
        'no-jsx-ternary',
        'no-relative-parent-import',
        'no-type-outside-type-file',
        'no-type-suffix-in-name',
        'one-type-per-type-file',
        'require-jsdoc-internal',
        'require-jsdoc-public',
        'schema-one-per-file',
      ].sort()
    );
  });

  test('configs.base is a getter that returns a config array', () => {
    expect(Array.isArray(hsp.configs!.base)).toBe(true);
    expect((hsp.configs!.base as unknown[]).length).toBeGreaterThan(0);
  });

  test('named factory exports are callable', () => {
    expect(typeof withTypescript).toBe('function');
  });

  test('configs.biomeCompat is a getter returning the biome-compat block', () => {
    const cfg = hsp.configs!.biomeCompat as Array<{ name?: string; rules?: Record<string, unknown> }>;

    expect(Array.isArray(cfg)).toBe(true);

    const block = cfg.find((c) => {
      return c.name === 'hsp/biome-compat';
    });

    expect(block!.rules!['@stylistic/indent']).toBe('off');
  });

  test('configs.biomeCompat returns a fresh array on each access', () => {
    expect(hsp.configs!.biomeCompat).not.toBe(hsp.configs!.biomeCompat);
  });
});
