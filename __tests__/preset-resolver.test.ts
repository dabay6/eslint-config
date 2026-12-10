import type { Linter } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';

const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));
/** A project whose folder name the resolver reads as a pattern. */
const MISREAD = path.join(FIXTURES, 'preset-glob-(v2)');
/** A project whose path has no pattern character. */
const PLAIN = path.join(FIXTURES, 'vue-app');

const PRESETS = [
  { block: 'dabay6/typescript', build: withTypescript, extra: {}, preset: 'withTypescript' },
  {
    block: 'dabay6/vue-sfc-parser',
    build: withVue,
    extra: { extensions: ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'] },
    preset: 'withVue',
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(PRESETS)('$preset: the tsconfig it gives the import resolver', ({ block, build, extra }) => {
  /** The block's whole `import-x/resolver` value for a project at `root`, with the process working in `cwd`. */
  const resolverFrom = (cwd: string, root: string) => {
    vi.spyOn(process, 'cwd').mockReturnValue(cwd);

    const config = build({ tsconfigRootDir: root }) as Linter.Config[];
    const found = config.find((entry) => {
      return entry.name === block;
    });

    return found?.settings?.['import-x/resolver'];
  };

  test('a plain path is given as it is, from any working directory', () => {
    const expected = {
      typescript: { alwaysTryTypes: true, ...extra, project: path.join(PLAIN, 'tsconfig.json') },
    };

    expect(resolverFrom(FIXTURES, PLAIN)).toEqual(expected);
    expect(resolverFrom(path.join(PLAIN, 'src'), PLAIN)).toEqual(expected);
  });

  test('a misread path is given relative to a working directory below the project', () => {
    expect(resolverFrom(path.join(MISREAD, 'packages', 'web'), MISREAD)).toEqual({
      typescript: { alwaysTryTypes: true, ...extra, project: path.join('..', '..', 'tsconfig.json') },
    });
  });

  test('a misread path is given relative to the project folder itself', () => {
    expect(resolverFrom(MISREAD, MISREAD)).toEqual({
      typescript: { alwaysTryTypes: true, ...extra, project: 'tsconfig.json' },
    });
  });

  test('a misread path whose relative path is misread too is given as it is', () => {
    expect(resolverFrom(FIXTURES, MISREAD)).toEqual({
      typescript: { alwaysTryTypes: true, ...extra, project: path.join(MISREAD, 'tsconfig.json') },
    });
  });
});
