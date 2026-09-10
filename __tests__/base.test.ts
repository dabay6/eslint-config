import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';

import { expectFormatterStylisticOff, getRuleOptions } from './test-utils.ts';

describe('withBase', () => {
  test('returns a non-empty flat-config array', () => {
    const cfg = withBase();

    expect(Array.isArray(cfg)).toBe(true);
    expect(cfg.length).toBeGreaterThan(0);
  });

  test('with no namedGroups, sort-imports has no customGroups and a clean groups order', () => {
    const opts = getRuleOptions(withBase(), 'perfectionist/sort-imports');

    expect(opts.customGroups).toEqual([]);
    expect(opts.groups).not.toContain('enterprise');
    expect(opts.groups).not.toContain('react');
  });

  test('namedGroups become customGroups and are spliced into groups by position', () => {
    const opts = getRuleOptions(
      withBase({
        namedGroups: [
          { name: 'enterprise', patterns: ['^@enterprise/.+'], position: 'internal' },
          { name: 'react', patterns: ['^react$'], position: 'leading' },
        ],
      }),
      'perfectionist/sort-imports'
    );

    expect(opts.customGroups).toEqual([
      { elementNamePattern: ['^@enterprise/.+'], groupName: 'enterprise', type: 'alphabetical' },
      { elementNamePattern: ['^react$'], groupName: 'react', type: 'alphabetical' },
    ]);
    const flat = (opts.groups as Array<string[] | string>).flat();

    expect(flat.indexOf('react')).toBeLessThan(flat.indexOf('external'));
    expect(flat.indexOf('enterprise')).toBeGreaterThan(flat.indexOf('external'));
  });

  test('internalPatterns flow into internalPattern alongside the ~ alias', () => {
    const opts = getRuleOptions(withBase({ internalPatterns: ['dashboard/.+'] }), 'perfectionist/sort-imports');

    expect(opts.internalPattern).toContain('dashboard/.+');
    expect(opts.internalPattern).toContain('~/.+');
  });

  test('formatter "biome" appends the biome-compat off-block', () => {
    const cfg = withBase({ formatter: 'biome' });

    expectFormatterStylisticOff(cfg);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/max-len'] === 'off' })).toBe(true);
  });

  test('without formatter, stylistic rules are not disabled', () => {
    const cfg = withBase();

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(false);
  });

  test('overrides adds a final dabay6/overrides block with the given rules', () => {
    const cfg = withBase({ overrides: { 'id-length': 'off' } });
    const block = cfg.find((c) => { return c.name === 'dabay6/overrides' });

    expect(block).toBeDefined();
    expect(block!.rules!['id-length']).toBe('off');
    expect(cfg.at(-1)).toBe(block); // must be last (last-wins)
  });

  test('without overrides, no dabay6/overrides block is appended', () => {
    const cfg = withBase();

    expect(cfg.some((c) => { return c.name === 'dabay6/overrides' })).toBe(false);
  });

  test('idLength extends exceptions and overrides min', () => {
    const opts = getRuleOptions(withBase({ idLength: { exceptions: ['x'], min: 3 } }), 'id-length');

    expect(opts.min).toBe(3);
    expect(opts.exceptions).toEqual(expect.arrayContaining(['_', 'a', 'b', 'e', 'g', 'i', 'r', 'x']));
  });

  test('without idLength, id-length keeps the defaults', () => {
    const opts = getRuleOptions(withBase(), 'id-length');

    expect(opts.min).toBe(2);
    expect(opts.exceptions).toEqual(['_', 'a', 'b', 'e', 'g', 'i', 'r']);
  });

  test('warns on namespace imports via custom dabay6/no-namespace (stock rule removed)', () => {
    const cfg = withBase();
    const block = cfg.find((c) => { return c.name === 'enterprise/base' });

    expect(block!.rules!['dabay6/no-namespace']).toBe('warn');
    expect(block!.rules!['import-x/no-namespace']).toBeUndefined();
  });
});
