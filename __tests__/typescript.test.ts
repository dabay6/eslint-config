import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withTypescript } from '../src/typescript.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

describe('withTypescript', () => {
  test('wires the three hsp rules at error in a base (non-test) block', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const withHsp = cfg.find((c) => { return c.rules?.['hsp/no-exported-type-outside-type-file'] === 'error' });

    expect(withHsp).toBeTruthy();
    expect(withHsp!.rules!['hsp/no-inline-object-type']).toBe('error');
    expect(withHsp!.rules!['hsp/one-type-per-type-file']).toBe('error');
  });

  test('turns no-inline-object-type and no-exported-type-outside-type-file OFF in the tests block', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const testsBlock = cfg.find((c) => {
      const isTests = Array.isArray(c.files) && c.files.some((f) => { return String(f).includes('__tests__') });

      return isTests && c.rules?.['hsp/no-inline-object-type'] === 'off';
    });

    expect(testsBlock).toBeTruthy();
    expect(testsBlock!.rules!['hsp/no-exported-type-outside-type-file']).toBe('off');
  });

  test('registers the hsp plugin under the hsp namespace', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT });
    const pluginBlock = cfg.find((c) => { return c.plugins?.hsp });

    expect(pluginBlock).toBeTruthy();
  });
});
