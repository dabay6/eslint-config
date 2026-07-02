import { describe, expect, test } from 'vitest';

import hsp, { withTypescript } from '@/index.ts';

describe('plugin index', () => {
  test('default export exposes the three rules', () => {
    expect(Object.keys(hsp.rules!)).toEqual(
      expect.arrayContaining([
        'no-exported-type-outside-type-file',
        'no-inline-object-type',
        'one-type-per-type-file',
      ])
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
