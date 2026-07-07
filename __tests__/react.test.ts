import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withReact } from '@/react.ts';

import { expectFinalOverridesBlock, expectFormatterStylisticOff } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

describe('withReact', () => {
  test('contributes react/react-related as leading import groups', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['perfectionist/sort-imports'] });
    const opts = (block!.rules!['perfectionist/sort-imports'] as ['error', Record<string, unknown>])[1];
    const names = (opts.customGroups as Array<{ groupName: string }>).map((g) => { return g.groupName });

    expect(names).toContain('react');
    expect(names).toContain('react-related');
    const flat = (opts.groups as Array<string[] | string>).flat();

    expect(flat.indexOf('react')).toBeLessThan(flat.indexOf('external'));
  });

  test('componentLibrary turns off react-refresh/only-export-components', () => {
    const cfg = withReact({ componentLibrary: true, tsconfigRootDir: ROOT });
    const off = cfg.find((c) => { return c.rules?.['react-refresh/only-export-components'] === 'off' });

    expect(off).toBeTruthy();
  });

  test('default (componentLibrary false) leaves only-export-components as warn', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const warn = cfg.find((c) => {
      const v = c.rules?.['react-refresh/only-export-components'];

      return Array.isArray(v) ? v[0] === 'warn' : v === 'warn';
    });

    expect(warn).toBeTruthy();
  });

  test('wires no-jsx-ternary at error in the tsx block', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['hsp/no-jsx-ternary'] === 'error' });

    expect(block).toBeTruthy();
    expect(block!.plugins?.hsp).toBeTruthy();
  });

  test('formatter "biome" disables formatter-owned stylistic rules', () => {
    expectFormatterStylisticOff(withReact({ formatter: 'biome', tsconfigRootDir: ROOT }));
  });

  test('overrides is the final block, even after the componentLibrary block', () => {
    const cfg = withReact({ componentLibrary: true, overrides: { 'id-length': 'off' }, tsconfigRootDir: ROOT });

    expectFinalOverridesBlock(cfg, 'id-length', 'off');
  });
});
