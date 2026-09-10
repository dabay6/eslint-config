import { describe, expect, test } from 'vitest';

import { relaxTests } from '@/relax-tests.ts';

describe('relaxTests', () => {
  test('is scoped to test globs and turns off id-length + the no-unsafe family', () => {
    const block = relaxTests.find((c) => {
      return c.name === 'dabay6/relax-tests';
    });

    expect(block).toBeDefined();
    expect(block!.files).toEqual(expect.arrayContaining(['**/*.test.{ts,tsx}']));
    expect(block!.rules!['id-length']).toBe('off');
    expect(block!.rules!['@typescript-eslint/no-unsafe-call']).toBe('off');
  });
});
