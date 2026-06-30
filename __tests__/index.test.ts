import { describe, expect, test } from 'vitest';

import hsp, { withTypescript } from '../src/index.ts';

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
});
