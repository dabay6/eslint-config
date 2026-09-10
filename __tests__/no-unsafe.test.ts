import { describe, expect, test } from 'vitest';

import { disableUnsafe, NO_UNSAFE_RULES } from '@/no-unsafe.ts';

describe('disableUnsafe', () => {
  test('turns every no-unsafe-* rule off in one block', () => {
    const block = disableUnsafe.find((c) => {
      return c.name === 'dabay6/disable-unsafe';
    });

    expect(block).toBeDefined();

    for (const rule of NO_UNSAFE_RULES) {
      expect(block!.rules![rule]).toBe('off');
    }
  });
});
