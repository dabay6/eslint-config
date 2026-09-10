import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withPreact } from '@/preact.ts';

import { getSortImportGroupNames } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

describe('withPreact', () => {
  test('wires the shared JSX rules (no-jsx-ternary at error, sort-jsx-props)', () => {
    const cfg = withPreact({ tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['dabay6/no-jsx-ternary'] === 'error' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['perfectionist/sort-jsx-props'] })).toBe(true);
  });

  test('hoists preact as a leading import group', () => {
    const names = getSortImportGroupNames(withPreact({ tsconfigRootDir: ROOT }));

    expect(names).toContain('preact');
  });

  test('includes the DOM-only testing-library block, not the react one', () => {
    const cfg = withPreact({ tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.name === 'dabay6/testing-library-dom-tests-only' })).toBe(true);
    expect(cfg.some((c) => { return c.name === 'dabay6/testing-library-react-tests-only' })).toBe(false);
  });

  test('wires react-refresh/only-export-components at warn by default', () => {
    const cfg = withPreact({ tsconfigRootDir: ROOT });
    const warn = cfg.find((c) => {
      const value = c.rules?.['react-refresh/only-export-components'];

      return Array.isArray(value) ? value[0] === 'warn' : value === 'warn';
    });

    expect(warn).toBeTruthy();
  });

  test('componentLibrary turns react-refresh/only-export-components off', () => {
    const cfg = withPreact({ componentLibrary: true, tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['react-refresh/only-export-components'] === 'off' })).toBe(true);
  });

  test('overrides is the final block', () => {
    const cfg = withPreact({ overrides: { 'id-length': 'off' }, tsconfigRootDir: ROOT });

    expect(cfg.at(-1)!.name).toBe('dabay6/overrides');
  });
});
