// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { describe, expect, test } from 'vitest';

import { withBase } from '../src/base.ts';

describe('withBase', () => {
  test('returns a non-empty flat-config array', () => {
    const cfg = withBase();
    expect(Array.isArray(cfg)).toBe(true);
    expect(cfg.length).toBeGreaterThan(0);
  });

  test('with no namedGroups, sort-imports has no customGroups and a clean groups order', () => {
    const cfg = withBase();
    const block = cfg.find((c) => c?.rules?.['perfectionist/sort-imports']);
    const opts = block.rules['perfectionist/sort-imports'][1];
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
    const opts = cfg.find((c) => c?.rules?.['perfectionist/sort-imports']).rules['perfectionist/sort-imports'][1];
    expect(opts.customGroups).toEqual([
      { elementNamePattern: ['^@enterprise/.+'], groupName: 'enterprise', type: 'alphabetical' },
      { elementNamePattern: ['^react$'], groupName: 'react', type: 'alphabetical' },
    ]);
    const flat = opts.groups.flat();
    expect(flat.indexOf('react')).toBeLessThan(flat.indexOf('external'));
    expect(flat.indexOf('enterprise')).toBeGreaterThan(flat.indexOf('external'));
  });

  test('internalPatterns flow into internalPattern alongside the ~ alias', () => {
    const cfg = withBase({ internalPatterns: ['dashboard/.+'] });
    const opts = cfg.find((c) => c?.rules?.['perfectionist/sort-imports']).rules['perfectionist/sort-imports'][1];
    expect(opts.internalPattern).toContain('dashboard/.+');
    expect(opts.internalPattern).toContain('~/.+');
  });
});
