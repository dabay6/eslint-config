import type { ESLint } from 'eslint';
import boundaries from 'eslint-plugin-boundaries';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { withTypescript } from '@/typescript.ts';

import { lintBoundaries } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/arch-app', import.meta.url));

// Pins the WARNING-FREE modern eslint-plugin-boundaries v6 API shape the generator
// (Task 4) must emit: the `boundaries/dependencies` rule (NOT the deprecated
// `element-types`), object selectors (`{ type, captured }`), `{{ from.captured.x }}`
// template syntax, and element descriptors with `mode: 'file'` + `capture`. The
// legacy `element-types`/`no-private` rules, array selectors, and `${...}` templates
// all emit deprecation warnings in v6 and must not be used.
const boundariesConfig = {
  name: 'dabay6/architecture',
  plugins: { boundaries: boundaries as unknown as ESLint.Plugin },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        rules: [
          {
            allow: [
              { to: { type: 'global' } },
              { to: { captured: { name: '{{ from.captured.name }}' }, type: 'feature' } },
              { to: { captured: { feature: '{{ from.captured.name }}' }, type: 'feature-internal' } },
            ],
            from: [{ type: 'feature' }],
          },
          {
            allow: [
              { to: { type: 'global' } },
              { to: { captured: { name: '{{ from.captured.feature }}' }, type: 'feature' } },
              { to: { captured: { feature: '{{ from.captured.feature }}' }, type: 'feature-internal' } },
            ],
            from: [{ type: 'feature-internal' }],
          },
          { allow: [{ to: { type: 'global' } }], from: [{ type: 'global' }] },
        ],
      },
    ],
  },
  settings: {
    'boundaries/elements': [
      { capture: ['name'], mode: 'file', pattern: ['src/features/(*)/*'], type: 'feature' },
      { capture: ['feature', 'folder'], mode: 'file', pattern: ['src/features/(*)/(*)/**'], type: 'feature-internal' },
      { mode: 'file', pattern: ['src/global/**'], type: 'global' },
    ],
    'boundaries/ignore': [],
    'boundaries/root-path': resolve(ROOT),
  },
};

const boundaryErrors = async (relPath: string) => {
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: ROOT }),
    boundariesConfig,
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(ROOT, overrideConfig, relPath);
};

describe('eslint-plugin-boundaries characterization (modern v6 API)', () => {
  test('allows feature -> global and feature-internal -> own feature root', async () => {
    expect(await boundaryErrors('src/features/reports/report.tsx')).toEqual([]);
    expect(await boundaryErrors('src/features/reports/hooks/use-report.ts')).toEqual([]);
  });

  test('disallows feature -> another feature', async () => {
    expect((await boundaryErrors('src/features/calendar/calendar.tsx')).length).toBeGreaterThan(0);
  });
});

describe('the modern API emits no deprecation warnings', () => {
  let warnings: string[] = [];

  beforeEach(() => {
    warnings = [];
    vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
      warnings.push(args.map((a) => { return String(a) }).join(' '));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('no boundaries deprecation warning is logged during a lint run', async () => {
    await boundaryErrors('src/features/reports/report.tsx');

    expect(warnings.filter((w) => { return w.includes('boundaries') })).toEqual([]);
  });
});
