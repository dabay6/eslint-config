import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';

describe('withBase', () => {
  test('returns a non-empty flat-config array', () => {
    const cfg = withBase();

    expect(Array.isArray(cfg)).toBe(true);
    expect(cfg.length).toBeGreaterThan(0);
  });

  test('with no namedGroups, sort-imports has no customGroups and a clean groups order', () => {
    const cfg = withBase();
    const block = cfg.find((c) => { return c.rules?.['perfectionist/sort-imports'] });
    const opts = (block!.rules!['perfectionist/sort-imports'] as ['error', Record<string, unknown>])[1];

    expect(opts.customGroups).toEqual([]);
    expect(opts.groups).not.toContain('enterprise');
    expect(opts.groups).not.toContain('react');
  });

  test('namedGroups become customGroups and are spliced into groups by position', () => {
    const cfg = withBase({
      namedGroups: [
        { name: 'enterprise', patterns: ['^@enterprise/.+'], position: 'internal' },
        { name: 'react', patterns: ['^react$'], position: 'leading' },
      ],
    });
    const entry = cfg.find((c) => { return c.rules?.['perfectionist/sort-imports'] });
    const opts = (entry!.rules!['perfectionist/sort-imports'] as ['error', Record<string, unknown>])[1];

    expect(opts.customGroups).toEqual([
      { elementNamePattern: ['^@enterprise/.+'], groupName: 'enterprise', type: 'alphabetical' },
      { elementNamePattern: ['^react$'], groupName: 'react', type: 'alphabetical' },
    ]);
    const flat = (opts.groups as Array<string[] | string>).flat();

    expect(flat.indexOf('react')).toBeLessThan(flat.indexOf('external'));
    expect(flat.indexOf('enterprise')).toBeGreaterThan(flat.indexOf('external'));
  });

  test('internalPatterns flow into internalPattern alongside the ~ alias', () => {
    const cfg = withBase({ internalPatterns: ['dashboard/.+'] });
    const entry = cfg.find((c) => { return c.rules?.['perfectionist/sort-imports'] });
    const opts = (entry!.rules!['perfectionist/sort-imports'] as ['error', Record<string, unknown>])[1];

    expect(opts.internalPattern).toContain('dashboard/.+');
    expect(opts.internalPattern).toContain('~/.+');
  });

  test('formatter "biome" appends the biome-compat off-block', () => {
    const cfg = withBase({ formatter: 'biome' });

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/quotes'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/max-len'] === 'off' })).toBe(true);
  });

  test('without formatter, stylistic rules are not disabled', () => {
    const cfg = withBase();

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(false);
  });
});
