import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withInk } from '@/ink.ts';

import { getSortImportGroupNames } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

describe('withInk', () => {
  test('wires the shared JSX rules (no-jsx-ternary at error, sort-jsx-props)', () => {
    const cfg = withInk({ tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['dabay6/no-jsx-ternary'] === 'error' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['perfectionist/sort-jsx-props'] })).toBe(true);
  });

  test('hoists react and ink as leading import groups', () => {
    const names = getSortImportGroupNames(withInk({ tsconfigRootDir: ROOT }));

    expect(names).toContain('react');
    expect(names).toContain('ink');
  });

  test('does not actively wire react-refresh (only the inherited off) or a testing-library block', () => {
    const cfg = withInk({ tsconfigRootDir: ROOT });
    // withTypescript's tests block sets only-export-components to 'off' defensively;
    // withInk must not activate it (warn/error) or add a testing-library block.
    const activeRefresh = cfg.some((c) => {
      const value = c.rules?.['react-refresh/only-export-components'];

      return value !== undefined && value !== 'off';
    });

    expect(activeRefresh).toBe(false);
    expect(cfg.some((c) => { return c.name?.includes('testing-library') })).toBe(false);
  });

  test('overrides is the final block', () => {
    const cfg = withInk({ overrides: { 'id-length': 'off' }, tsconfigRootDir: ROOT });

    expect(cfg.at(-1)!.name).toBe('dabay6/overrides');
    expect(cfg.at(-1)!.rules!['id-length']).toBe('off');
  });
});
