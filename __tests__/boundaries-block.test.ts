import { describe, expect, test } from 'vitest';

import { boundariesBlock } from '@/boundaries-block.ts';

describe('boundariesBlock', () => {
  test('assembles a single boundaries block with plugin, settings, and the dependencies rule', () => {
    const cfg = boundariesBlock({
      elements: [{ pattern: ['src/global/**'], type: 'global' }],
      ignore: ['@scope/**'],
      name: 'dabay6/test',
      rootDir: '/abs/root',
      rules: [{ allow: [{ to: { type: 'global' } }], from: [{ type: 'global' }] }],
    });
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block).toBeDefined();
    expect(block!.plugins?.boundaries).toBeDefined();
    expect(block!.settings!['boundaries/root-path']).toBe('/abs/root');
    expect(block!.settings!['boundaries/ignore']).toEqual(['@scope/**']);
    expect(block!.settings!['boundaries/elements']).toHaveLength(1);

    const dependencies = block!.rules!['boundaries/dependencies'] as ['error', { default: string; rules: unknown[] }];

    expect(dependencies[0]).toBe('error');
    expect(dependencies[1].default).toBe('disallow');
    expect(dependencies[1].rules).toHaveLength(1);
  });

  test('does not use the deprecated element-types or no-private rules', () => {
    const cfg = boundariesBlock({ elements: [], ignore: [], name: 'dabay6/test', rootDir: '/r', rules: [] });
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block!.rules!['boundaries/element-types']).toBeUndefined();
    expect(block!.rules!['boundaries/no-private']).toBeUndefined();
  });
});
