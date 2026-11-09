import { ESLint } from 'eslint';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, describe, expect, test, vi } from 'vitest';

import { withBase } from '@/base.ts';
import { withReact } from '@/react.ts';
import { withTypescript } from '@/typescript.ts';

/** Every temporary project this file makes, removed after the tests. */
const made: string[] = [];

/** A factory that takes the two options these tests set. */
type Factory = (options: { gitignore?: boolean; tsconfigRootDir: string }) => { name?: string }[];

/**
 * Makes a temporary project holding the given files, plus an empty `tsconfig.json` at its root.
 *
 * @param files - File paths below the project root, and their contents
 * @returns The project root, with symlinks and short names resolved
 */
const project = (files: Record<string, string>): string => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'dabay6-gitignore-')));

  made.push(root);

  for (const [file, content] of Object.entries({ 'tsconfig.json': '{}', ...files })) {
    const target = path.join(root, file);

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }

  return root;
};

/**
 * Whether ESLint, run from `cwd` with a config, ignores a file.
 *
 * @param config - The config array
 * @param cwd - ESLint's working directory, the folder its config file would sit in
 * @param file - The file's path below `cwd`
 * @returns True when the file is ignored
 */
const ignored = async (config: unknown, cwd: string, file: string): Promise<boolean> => {
  const engine = new ESLint({
    cwd,
    overrideConfig: config as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });

  return engine.isPathIgnored(path.join(cwd, file));
};

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(() => {
  for (const root of made) {
    fs.rmSync(root, { force: true, recursive: true });
  }
});

describe('the .gitignore block', () => {
  test('ignores what the root .gitignore lists (IGN-1)', async () => {
    const root = project({
      '.gitignore': 'generated/\n*.tmp.js\n',
      'generated/a.js': '',
      'src/a.js': '',
      'x.tmp.js': '',
    });
    const config = withBase({ tsconfigRootDir: root });

    expect(await ignored(config, root, 'generated/a.js')).toBe(true);
    expect(await ignored(config, root, 'x.tmp.js')).toBe(true);
    expect(await ignored(config, root, 'src/a.js')).toBe(false);
  });

  test('reads a .gitignore with CRLF line endings (IGN-8)', async () => {
    const root = project({ '.gitignore': 'generated/\r\n*.tmp.js\r\n', 'generated/a.js': '', 'x.tmp.js': '' });
    const config = withBase({ tsconfigRootDir: root });

    expect(await ignored(config, root, 'generated/a.js')).toBe(true);
    expect(await ignored(config, root, 'x.tmp.js')).toBe(true);
  });

  test('skips a missing .gitignore or project root without a warning (IGN-3)', async () => {
    const warn = vi.spyOn(console, 'warn');
    const root = project({ 'generated/a.js': '' });
    const config = withBase({ tsconfigRootDir: root });

    expect(await ignored(config, root, 'generated/a.js')).toBe(false);
    expect(
      config.some((block) => {
        return block.name === 'dabay6/gitignore';
      })
    ).toBe(false);
    expect(() => {
      return withBase({ tsconfigRootDir: path.join(root, 'missing') });
    }).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
  });

  test('throws with the path when the .gitignore exists but cannot be read (IGN-3)', () => {
    const root = project({});

    fs.mkdirSync(path.join(root, '.gitignore'));

    expect(() => {
      return withBase({ tsconfigRootDir: root });
    }).toThrow(path.join(root, '.gitignore'));
  });

  test('a ! line cannot un-ignore dist or node_modules (IGN-5)', async () => {
    const root = project({ '.gitignore': '!dist\n!node_modules\n', 'dist/a.js': '', 'node_modules/pkg/a.js': '' });
    const config = withBase({ tsconfigRootDir: root });
    const names = config.map((block) => {
      return block.name;
    });

    expect(names.indexOf('dabay6/gitignore')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('dabay6/gitignore')).toBeLessThan(names.indexOf('enterprise/ignores'));
    expect(await ignored(config, root, 'dist/a.js')).toBe(true);
    expect(await ignored(config, root, 'node_modules/pkg/a.js')).toBe(true);
  });

  test('anchors the patterns when tsconfigRootDir is below the config folder (IGN-6)', async () => {
    const root = project({ 'out/a.js': '', 'sub/.gitignore': '/out\n', 'sub/out/a.js': '' });
    const config = withBase({ tsconfigRootDir: path.join(root, 'sub') });

    expect(await ignored(config, root, 'sub/out/a.js')).toBe(true);
    expect(await ignored(config, root, 'out/a.js')).toBe(false);
  });

  test('anchors the patterns when tsconfigRootDir is above the config folder (IGN-6)', async () => {
    const root = project({ '.gitignore': '/pkg/out\n', 'pkg/a.js': '', 'pkg/out/a.js': '' });
    const config = withBase({ tsconfigRootDir: root });

    expect(await ignored(config, path.join(root, 'pkg'), 'out/a.js')).toBe(true);
    expect(await ignored(config, path.join(root, 'pkg'), 'a.js')).toBe(false);
  });

  test.each<[string, Factory]>([
    ['withBase', withBase],
    ['withTypescript', withTypescript],
    ['withReact', withReact],
  ])('%s passes gitignore down, on by default and off with false (IGN-7)', async (_name, factory) => {
    const root = project({ '.gitignore': 'generated/\n', 'generated/a.js': '' });

    expect(await ignored(factory({ tsconfigRootDir: root }), root, 'generated/a.js')).toBe(true);
    expect(await ignored(factory({ gitignore: false, tsconfigRootDir: root }), root, 'generated/a.js')).toBe(false);
  });
});
