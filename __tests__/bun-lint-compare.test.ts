import path from 'node:path';
import { describe, expect, test } from 'vitest';

import { differencesOf, findingsOf, onlyIn } from '#scripts/bun-lint/compare.mjs';
import { gapsOf, pluginOf } from '#scripts/bun-lint/coverage.mjs';

const ROOT = path.resolve('sample');

/** One linter's outcome, with nothing found and nothing fixed unless given. */
const outcome = (findings: string[] = [], fixed: Record<string, string> = {}) => {
  return { findings, fixed };
};

describe('findingsOf', () => {
  test('gives file, position, rule and severity, and leaves the wording out (CHECK-2)', () => {
    const results = [
      {
        filePath: path.join(ROOT, 'src', 'a.ts'),
        messages: [
          { column: 3, line: 2, message: 'worded one way', ruleId: 'no-debugger', severity: 2 },
          { column: 1, line: 5, message: 'unused comment', ruleId: null, severity: 1 },
        ],
      },
    ];

    expect(findingsOf(results, ROOT)).toEqual([
      'src/a.ts:2:3 no-debugger (error)',
      'src/a.ts:5:1 no rule (warning)',
    ]);
  });
});

describe('onlyIn', () => {
  test('counts repeated findings (CHECK-2)', () => {
    expect(onlyIn(['a', 'a', 'b'], ['a', 'b'])).toEqual(['a']);
    expect(onlyIn(['a'], ['a', 'a'])).toEqual([]);
  });
});

describe('differencesOf', () => {
  test('is empty when findings and fixed files are the same', () => {
    expect(differencesOf(outcome(['x'], { 'a.ts': '1\n' }), outcome(['x'], { 'a.ts': '1\n' }))).toEqual([]);
  });

  test('says which linter reported what the other did not (CHECK-5)', () => {
    expect(differencesOf(outcome(['x']), outcome(['y']))).toEqual(['only bun lint reports x', 'only ESLint reports y']);
  });

  test('shows the first line where the fixed files part (CHECK-3, CHECK-5)', () => {
    const [difference] = differencesOf(outcome([], { 'a.ts': 'one\ntwo\n' }), outcome([], { 'a.ts': 'one\n2\n' }));

    expect(difference).toContain('--fix leaves a.ts different from line 2');
    expect(difference).toContain('bun lint: two');
    expect(difference).toContain('ESLint:   2');
  });

  test('sees a fixed file one linter shortened', () => {
    const [difference] = differencesOf(outcome([], { 'a.ts': 'one' }), outcome([], { 'a.ts': 'one\ntwo' }));

    expect(difference).toContain('from line 2');
    expect(difference).toContain('bun lint: (end of file)');
  });
});

describe('gapsOf', () => {
  const plain = ['no-debugger', 'unicorn/a'];

  test('names the plugin a rule belongs to', () => {
    expect(pluginOf('no-debugger')).toBe('eslint');
    expect(pluginOf('@typescript-eslint/no-floating-promises')).toBe('@typescript-eslint');
  });

  test('wants a finding from every plugin the config turns on (SAMPLE-4)', () => {
    const set = { cover: 'every-plugin', name: 'base' };

    expect(gapsOf(set, plain, ['no-debugger'], plain)).toEqual(['no finding from the plugin unicorn']);
    expect(gapsOf(set, plain, plain, plain)).toEqual([]);
  });

  test('wants three rules of the factory itself, or all when it adds fewer (SAMPLE-4)', () => {
    const set = { cover: 'own-rules', name: 'zod' };
    const zod = ['zod/a', 'zod/b', 'zod/c', 'zod/d'];

    expect(gapsOf(set, [...plain, ...zod], ['zod/a', 'zod/b'], plain)).toHaveLength(1);
    expect(gapsOf(set, [...plain, ...zod], ['zod/a', 'zod/b', 'zod/c'], plain)).toEqual([]);
    expect(gapsOf(set, [...plain, 'boundaries/a'], ['boundaries/a'], plain)).toEqual([]);
  });

  test('fails a set whose factory seems to add nothing', () => {
    expect(gapsOf({ cover: 'own-rules', name: 'ink' }, plain, plain, plain)).toHaveLength(1);
  });
});
