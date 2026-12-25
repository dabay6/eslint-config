import plugin from 'eslint-plugin-tailwindcss';
import { describe, expect, test } from 'vitest';

import { withTailwind } from '@/tailwind.ts';

describe('withTailwind', () => {
  test('returns a non-empty flat-config array with no-custom-classname off', () => {
    const cfg = withTailwind();

    expect(cfg.length).toBeGreaterThan(0);
    const block = cfg.find((c) => { return c.rules?.['tailwindcss/no-custom-classname'] === 'off' });

    expect(block).toBeTruthy();
  });
  test('registers the plugin itself, not the copy its own config loads by path', () => {
    const blocks = withTailwind().filter((block) => {
      return block.plugins !== undefined;
    });

    expect(blocks).toHaveLength(1);
    expect(Object.getOwnPropertyDescriptor(blocks[0].plugins, 'tailwindcss')?.value).toBe(plugin);
  });
});
