import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withReact } from '@/react.ts';
import { TEST_GLOBS } from '@/test-globs.ts';

import {
  expectFinalOverridesBlock,
  expectFormatterStylisticOff,
  getRuleOptions,
  getSortImportGroupNames,
} from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

describe('withReact', () => {
  test('contributes react/react-related as leading import groups', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const names = getSortImportGroupNames(cfg);

    expect(names).toContain('react');
    expect(names).toContain('react-related');
    const opts = getRuleOptions(cfg, 'perfectionist/sort-imports');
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
    const block = cfg.find((c) => { return c.rules?.['dabay6/no-jsx-ternary'] === 'error' });

    expect(block).toBeTruthy();
    expect(block!.plugins?.dabay6).toBeTruthy();
  });

  test('wires no-children-prop at error in the tsx block', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['dabay6/no-children-prop'] === 'error' });

    expect(block).toBeTruthy();
  });

  test('wires props-name-suffix at error for *.props.ts', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['dabay6/props-name-suffix'] === 'error' });

    expect(block).toBeTruthy();
    expect(block!.files).toContain('**/*.props.ts');
  });

  test('wires the jest-dom recommended block, scoped to test files', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.name === 'dabay6/jest-dom-tests-only' });

    expect(block).toBeTruthy();
    expect(block!.files).toEqual(TEST_GLOBS);
    expect(block!.plugins?.['jest-dom']).toBeTruthy();
    expect(block!.rules?.['jest-dom/prefer-to-have-text-content']).toBeTruthy();
  });

  test('jest-dom block precedes the testing-library blocks', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const names = cfg.map((c) => { return c.name });

    expect(names.indexOf('dabay6/jest-dom-tests-only')).toBeLessThan(
      names.indexOf('dabay6/testing-library-dom-tests-only'),
    );
  });

  test('formatter "biome" disables formatter-owned stylistic rules', () => {
    expectFormatterStylisticOff(withReact({ formatter: 'biome', tsconfigRootDir: ROOT }));
  });

  test('overrides is the final block, even after the componentLibrary block', () => {
    const cfg = withReact({ componentLibrary: true, overrides: { 'id-length': 'off' }, tsconfigRootDir: ROOT });

    expectFinalOverridesBlock(cfg, 'id-length', 'off');
  });
});
