import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import dabay6, { withTypescript } from '@/index.ts';
import { dabay6Plugin } from '@/plugin.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

const PRESET_NAMES = [
  'base',
  'biomeCompat',
  'disableUnsafe',
  'html',
  'ink',
  'preact',
  'react',
  'relaxTests',
  'tailwind',
  'typescript',
  'zod',
];

describe('dabay6 plugin identity', () => {
  test('the default export is the plugin object the presets register', () => {
    expect(dabay6).toBe(dabay6Plugin);

    const registered = withTypescript({ tsconfigRootDir: ROOT })
      .map((block) => {
        return block.plugins?.dabay6;
      })
      .filter((plugin) => {
        return plugin !== undefined;
      });

    expect(registered.length).toBeGreaterThan(0);
    for (const plugin of registered) {
      expect(plugin).toBe(dabay6);
    }
  });

  test('configs is attached non-enumerable, writable and configurable', () => {
    expect(Object.keys(dabay6).sort()).toEqual(['meta', 'rules']);
    expect(Object.getOwnPropertyDescriptor(dabay6, 'configs')).toMatchObject({
      configurable: true,
      enumerable: false,
      writable: true,
    });
  });

  test('configs keeps every preset', () => {
    expect(Object.keys(dabay6.configs).sort()).toEqual([...PRESET_NAMES].sort());
  });

  test('registering the default export next to a preset loads without a redefine error', async () => {
    const overrideConfig = [...withTypescript({ tsconfigRootDir: ROOT }), { plugins: { dabay6 } }];
    const eslint = new ESLint({
      cwd: ROOT,
      overrideConfig: overrideConfig as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    const config = (await eslint.calculateConfigForFile('src/example.ts')) as { rules: Record<string, unknown> };

    expect(
      Object.keys(config.rules).some((ruleId) => {
        return ruleId.startsWith('dabay6/');
      })
    ).toBe(true);
  });
});
