import stylistic from '@stylistic/eslint-plugin';
import type { Linter, Rule } from 'eslint';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test, vi } from 'vitest';

import {
  lineDiff,
  lostSuppressions,
  MAX_ROUNDS,
  parseBiomeReport,
  runFixLoop,
  suppressionLines,
} from './biome-clash-loop.ts';

const LOOP_ROOT = fileURLToPath(new URL('./fixtures/biome-clash-loop', import.meta.url));

/** A Biome JSON report holding the given diagnostics. */
const reportOf = (diagnostics: unknown[]) => {
  return JSON.stringify({ diagnostics, summary: {} });
};

describe('parseBiomeReport', () => {
  test('groups code diagnostics by file, with their line (LOOP-2a)', () => {
    const stdout = reportOf([
      { category: 'lint/style/useConst', location: { path: 'src/a.ts', start: { line: 3 } } },
      { category: 'format', location: { path: 'src/a.ts', start: { line: 0 } } },
      { category: 'parse', location: { path: 'src/b.ts', start: { line: 1 } } },
      { category: 'suppressions/unused', location: { path: 'src/b.ts', start: { line: 2 } } },
    ]);

    expect(parseBiomeReport(stdout, ['src/a.ts', 'src/b.ts'])).toEqual(
      new Map([
        ['src/a.ts', ['biome:lint/style/useConst line 3', 'biome:format line 0']],
        ['src/b.ts', ['biome:parse line 1', 'biome:suppressions/unused line 2']],
      ])
    );
  });

  test('is a setup error when the output is not a JSON report (LOOP-3)', () => {
    expect(() => {
      return parseBiomeReport('Biome crashed', ['src/a.ts']);
    }).toThrow(/^setup error: Biome printed no JSON report/);
  });

  test.each(['configuration', 'deserialize', 'internalError/fs'])(
    'is a setup error when a diagnostic is a %s one (LOOP-3)',
    (category) => {
      const stdout = reportOf([{ category, location: { path: 'src/a.ts' }, message: 'bad' }]);

      expect(() => {
        return parseBiomeReport(stdout, ['src/a.ts']);
      }).toThrow(`setup error: ${category}: bad`);
    }
  );

  test('is a setup error when a diagnostic names no file (LOOP-3)', () => {
    const stdout = reportOf([{ category: 'lint/style/useConst', location: {}, message: 'no file' }]);

    expect(() => {
      return parseBiomeReport(stdout, ['src/a.ts']);
    }).toThrow('setup error: lint/style/useConst: no file');
  });

  test('is a setup error when a diagnostic names a file not in the list (LOOP-3)', () => {
    const stdout = reportOf([{ category: 'lint/style/useConst', location: { path: '/tmp/src/a.ts' } }]);

    expect(() => {
      return parseBiomeReport(stdout, ['src/a.ts']);
    }).toThrow('setup error: lint/style/useConst: diagnostic for a file not in the list: /tmp/src/a.ts');
  });
});

describe('lineDiff', () => {
  test('lists each differing line, before and after, with its number (CLASH-1)', () => {
    expect(lineDiff('a\nconst x = \'y\';\nb', 'a\nconst x = "y";\nb')).toBe(
      '2 - const x = \'y\';\n2 + const x = "y";'
    );
  });
});

describe('suppressionLines', () => {
  test('finds eslint-disable, eslint-enable and biome-ignore comments, trimmed (CLASH-3)', () => {
    const text = [
      'const a = 1;',
      '  // eslint-disable-next-line id-length',
      '/* eslint-enable id-length */',
      '// biome-ignore lint/style/useConst: kept',
    ].join('\n');

    expect(suppressionLines(text)).toEqual([
      '// eslint-disable-next-line id-length',
      '/* eslint-enable id-length */',
      '// biome-ignore lint/style/useConst: kept',
    ]);
  });
});

describe('lostSuppressions', () => {
  test('counts copies, so losing one of two identical comments is a loss (CLASH-3)', () => {
    const comment = '// eslint-disable-next-line id-length';
    const before = [comment, 'const a = 1;', comment, 'const b = 2;', '// biome-ignore lint: kept'].join('\n');
    const after = ['// biome-ignore lint: kept', comment, 'const a = 1;', 'const b = 2;'].join('\n');

    expect(lostSuppressions(before, after)).toEqual([comment]);
  });

  test('is empty when every comment is kept (CLASH-3)', () => {
    expect(lostSuppressions('// biome-ignore lint: kept\nconst a = 1;', '  // biome-ignore lint: kept')).toEqual([]);
  });
});

/** A pairing over the loop's own sample, with `config` as its whole ESLint config. */
const loopPairing = (name: string, config: Linter.Config[]) => {
  return { config, files: ['src/greeting.ts'], name, preset: 'node' as const, root: LOOP_ROOT };
};

/** A rule whose fix adds a line every time it runs, so no number of rounds ever settles. */
const growRule: Rule.RuleModule = {
  create: (context) => {
    return {
      Program: (node) => {
        context.report({
          fix: (fixer) => {
            return fixer.insertTextAfter(node, '// grown\n');
          },
          message: 'grow',
          node,
        });
      },
    };
  },
  meta: { fixable: 'code', type: 'layout' },
};

describe('runFixLoop', () => {
  // Biome's preset writes single quotes and this config demands double ones. Within each round Biome
  // undoes ESLint and ESLint redoes it, so the round's text comes back the same: the loop settles, and
  // the clash shows in Biome's report on the settled text (CLASH-2).
  test('reports tools that undo each other within a round as a CLASH-2 (CLASH-2)', async () => {
    const result = await runFixLoop(
      loopPairing('quotes', [
        {
          files: ['**/*.ts'],
          plugins: { '@stylistic': stylistic },
          rules: { '@stylistic/quotes': ['error', 'double'] },
        },
      ])
    );

    expect(result.clashes).toEqual([
      {
        detail: 'biome:format line 0',
        file: 'src/greeting.ts',
        items: ['biome:format'],
        kind: 'CLASH-2',
        pairing: 'quotes',
      },
    ]);
  });

  test('stops at the round limit with a CLASH-1 that shows the diff and both reports (LOOP-2, CLASH-1)', async () => {
    const result = await runFixLoop(
      loopPairing('grow', [
        { files: ['**/*.ts'], plugins: { local: { rules: { grow: growRule } } }, rules: { 'local/grow': 'error' } },
      ])
    );

    expect(result.rounds).toBe(MAX_ROUNDS);
    expect(result.clashes).toEqual([
      {
        detail: expect.stringContaining('+ // grown') as string,
        file: 'src/greeting.ts',
        items: ['eslint:local/grow'],
        kind: 'CLASH-1',
        pairing: 'grow',
      },
    ]);
  });

  test('removes its copy folder and leaves the sample unchanged (LOOP-1)', async () => {
    const before = fs.readFileSync(`${LOOP_ROOT}/src/greeting.ts`, 'utf8');
    const mkdtemp = vi.spyOn(fs, 'mkdtempSync');
    let copy: string;

    try {
      await runFixLoop(loopPairing('quotes', []));
      copy = mkdtemp.mock.results[0]?.value as string;
    } finally {
      mkdtemp.mockRestore();
    }

    expect(copy).toContain('biome-clash-quotes-');
    expect(fs.existsSync(copy)).toBe(false);
    expect(fs.readFileSync(`${LOOP_ROOT}/src/greeting.ts`, 'utf8')).toBe(before);
  });
});
