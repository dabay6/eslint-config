import { describe, expect, test } from 'vitest';

import { withTailwind } from '../src/tailwind.ts';

describe('withTailwind', () => {
  test('returns a non-empty flat-config array with no-custom-classname off', () => {
    const cfg = withTailwind();

    expect(cfg.length).toBeGreaterThan(0);
    const block = cfg.find((c) => { return c.rules?.['tailwindcss/no-custom-classname'] === 'off' });

    expect(block).toBeTruthy();
  });
});
