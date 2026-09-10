import { describe, expect, test } from 'vitest';

import { BIOME_OWNED_STYLISTIC_RULES, biomeCompat } from '@/biome-compat.ts';

const KEPT_ON = [
  '@stylistic/spaced-comment',
  '@stylistic/padding-line-between-statements',
  '@stylistic/lines-between-class-members',
  '@stylistic/no-floating-decimal',
];

describe('biomeCompat', () => {
  test('exposes exactly the 14 formatter-owned rules', () => {
    expect([...BIOME_OWNED_STYLISTIC_RULES].sort()).toEqual(
      [
        '@stylistic/arrow-parens',
        '@stylistic/arrow-spacing',
        '@stylistic/block-spacing',
        '@stylistic/dot-location',
        '@stylistic/eol-last',
        '@stylistic/function-call-argument-newline',
        '@stylistic/function-call-spacing',
        '@stylistic/implicit-arrow-linebreak',
        '@stylistic/indent',
        '@stylistic/linebreak-style',
        '@stylistic/max-len',
        '@stylistic/no-multi-spaces',
        '@stylistic/no-multiple-empty-lines',
        '@stylistic/quotes',
      ].sort()
    );
  });

  test('has a dabay6/biome-compat block turning every owned rule off', () => {
    const block = biomeCompat.find((c) => {
      return c.name === 'dabay6/biome-compat';
    });

    expect(block).toBeDefined();

    for (const rule of BIOME_OWNED_STYLISTIC_RULES) {
      expect(block!.rules![rule]).toBe('off');
    }
  });

  test('does not disable the kept-on rules', () => {
    const block = biomeCompat.find((c) => {
      return c.name === 'dabay6/biome-compat';
    });

    for (const rule of KEPT_ON) {
      expect(block!.rules![rule]).toBeUndefined();
    }
  });
});
