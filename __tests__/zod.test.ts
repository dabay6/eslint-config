import { describe, expect, test } from 'vitest';

import { withZod } from '@/zod.ts';

// Cast assumes the `dabay6/zod` block is always present (the first test asserts it);
// callers may skip `?.` on the result.
const block = (cfg: ReturnType<typeof withZod>) => {
  return cfg.find((c) => { return c.name === 'dabay6/zod' }) as { rules?: Record<string, unknown> };
};

describe('withZod correctness core', () => {
  test('returns a flat-config array with the dabay6/zod block', () => {
    const cfg = withZod();

    expect(Array.isArray(cfg)).toBe(true);
    expect(block(cfg)).toBeTruthy();
  });

  test('enables version-agnostic correctness rules at error', () => {
    const rules = block(withZod()).rules ?? {};

    expect(rules['zod/no-any-schema']).toBe('error');
    expect(rules['zod/no-unknown-schema']).toBe('error');
    expect(rules['zod/require-error-message']).toBe('error');
    expect(rules['zod/no-optional-and-default-together']).toBe('error');
    expect(rules['zod/no-throw-in-refine']).toBe('error');
    expect(rules['zod/consistent-schema-var-name']).toBe('error');
  });

  test('overrides win over the curated set', () => {
    const rules = block(withZod({ overrides: { 'zod/no-any-schema': 'off' } })).rules ?? {};

    expect(rules['zod/no-any-schema']).toBe('off');
  });
});

describe('withZod v4 gating', () => {
  test('default (v4) includes v4 preference rules', () => {
    const rules = block(withZod()).rules ?? {};

    expect(rules['zod/prefer-meta']).toBe('error');
    expect(rules['zod/no-native-enum']).toBe('error');
  });

  test('version 3 excludes the v4 layer but keeps the core', () => {
    const rules = block(withZod({ version: 3 })).rules ?? {};

    expect(rules['zod/prefer-meta']).toBeUndefined();
    expect(rules['zod/no-native-enum']).toBeUndefined();
    expect(rules['zod/no-any-schema']).toBe('error');
  });
});
