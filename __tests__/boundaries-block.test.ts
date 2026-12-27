import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { boundariesBlock, isMisreadAsProject } from '@/boundaries-block.ts';

const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));

/** Absolute path of a file or folder under the fixtures folder. */
const at = (...parts: string[]) => {
  return path.join(FIXTURES, ...parts);
};

/** Build a block for `rootDir` (and `tsconfigPath`, when given) with nothing else in it. */
const build = (rootDir: string, tsconfigPath?: string) => {
  return boundariesBlock({
    elements: [],
    factory: 'withTest',
    ignore: [],
    name: 'dabay6/test',
    rootDir,
    rules: [],
    tsconfigPath,
  });
};

/** The `import/resolver` setting of the block built for `rootDir` and `tsconfigPath`. */
const resolverOf = (rootDir: string, tsconfigPath?: string) => {
  return build(rootDir, tsconfigPath)[0].settings!['import/resolver'];
};

describe('boundariesBlock', () => {
  test('assembles a single boundaries block with plugin, settings, and the dependencies rule', () => {
    const cfg = boundariesBlock({
      elements: [{ pattern: ['src/global/**'], type: 'global' }],
      factory: 'withTest',
      ignore: ['src/generated/**'],
      name: 'dabay6/test',
      rootDir: '/abs/root',
      rules: [{ allow: [{ to: { type: 'global' } }], from: [{ type: 'global' }] }],
    });
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block).toBeDefined();
    expect(block!.plugins?.boundaries).toBeDefined();
    expect(block!.settings!['boundaries/root-path']).toBe('/abs/root');
    expect(block!.settings!['boundaries/ignore']).toEqual(['src/generated/**']);
    expect(block!.settings!['boundaries/elements']).toHaveLength(1);

    const dependencies = block!.rules!['boundaries/dependencies'] as ['error', { default: string; rules: unknown[] }];

    expect(dependencies[0]).toBe('error');
    expect(dependencies[1].default).toBe('disallow');
    expect(dependencies[1].rules).toHaveLength(1);
  });

  test('does not use the deprecated element-types or no-private rules', () => {
    const cfg = build('/r');
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block!.rules!['boundaries/element-types']).toBeUndefined();
    expect(block!.rules!['boundaries/no-private']).toBeUndefined();
  });
});

describe('boundariesBlock resolver: which tsconfig it follows', () => {
  test('a relative tsconfigPath resolves under rootDir', () => {
    expect(resolverOf(at('alias-extends'), 'tsconfig.base.json')).toEqual({
      typescript: { alwaysTryTypes: true, project: at('alias-extends', 'tsconfig.base.json') },
    });
  });

  test('an absolute tsconfigPath is used as given', () => {
    expect(resolverOf(at('alias-none'), at('workspace', 'tsconfig.json'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('workspace', 'tsconfig.json') },
    });
  });

  test('with no tsconfigPath, a tsconfig.json at rootDir is the default', () => {
    expect(resolverOf(at('arch-app'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('arch-app', 'tsconfig.json') },
    });
  });

  test('with no tsconfigPath and only a jsconfig.json at rootDir, that file is the default', () => {
    expect(resolverOf(at('alias-js'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('alias-js', 'jsconfig.json') },
    });
  });

  test('with both default files at rootDir, tsconfig.json wins', () => {
    expect(resolverOf(at('config-both'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('config-both', 'tsconfig.json') },
    });
  });

  test('with neither default file at rootDir, the resolver is set with no project and nothing throws', () => {
    expect(resolverOf(at('alias-none'))).toEqual({ typescript: { alwaysTryTypes: true } });
  });

  test('the block has no files key, so the resolver applies to every file it lints', () => {
    expect(build(at('arch-app'))[0].files).toBeUndefined();
  });

  test('a tsconfig with comments and trailing commas does not throw', () => {
    expect(resolverOf(at('ts-jsonc'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('ts-jsonc', 'tsconfig.json') },
    });
  });

  test('a tsconfig under a folder with glob characters in its name is named under tsconfig.configFile', () => {
    const resolver = resolverOf(at('glob-(v2)'), 'tsconfig.app.json');

    expect(resolver).toEqual({
      typescript: { alwaysTryTypes: true, tsconfig: { configFile: at('glob-(v2)', 'tsconfig.app.json') } },
    });
    expect((resolver as { typescript: object }).typescript).not.toHaveProperty('project');
  });
});

describe('boundariesBlock resolver: what it refuses', () => {
  /** The message of the error building a block for `rootDir` and `tsconfigPath` throws. */
  const errorOf = (rootDir: string, tsconfigPath?: string) => {
    try {
      build(rootDir, tsconfigPath);
    } catch (error) {
      return (error as Error).message;
    }

    return undefined;
  };

  test('a tsconfigPath that names a missing file throws, naming the factory, the path and the option', () => {
    const message = errorOf(at('arch-app'), 'tsconfig.missing.json');

    expect(message).toMatch(/^withTest: /);
    expect(message).toContain(at('arch-app', 'tsconfig.missing.json'));
    expect(message).toContain('tsconfigPath');
  });

  test('a tsconfigPath that names a folder throws, naming the path', () => {
    expect(errorOf(at('arch-app'), 'src')).toContain(at('arch-app', 'src'));
  });

  test('a tsconfigPath written as a glob pattern throws, naming the path, even when the pattern matches files', () => {
    expect(errorOf(at('alias-extends'), 'tsconfig*.json')).toContain(at('alias-extends', 'tsconfig*.json'));
  });

  test('a default tsconfig cut off mid-file throws, naming the path', () => {
    const message = errorOf(at('alias-broken'));

    expect(message).toMatch(/^withTest: /);
    expect(message).toContain(at('alias-broken', 'tsconfig.json'));
  });

  test('a tsconfig whose extends file is missing throws, naming the path and the resolver message', () => {
    const message = errorOf(at('tsconfig-extends-missing'));

    expect(message).toMatch(/^withTest: /);
    expect(message).toContain(at('tsconfig-extends-missing', 'tsconfig.json'));
    expect(message).toContain('Tsconfig not found');
  });
});

describe('isMisreadAsProject: which key the block names its tsconfig under', () => {
  test.each(['*', '?', '(', '[', '{'])('a path with %s is misread, on every system', (character) => {
    expect(isMisreadAsProject(`/home/u/app ${character}v2/tsconfig.json`, '/')).toBe(true);
    expect(isMisreadAsProject(String.raw`C:\u\app ${character}v2\tsconfig.json`, '\\')).toBe(true);
  });

  test('a backslash is misread where it is not the separator', () => {
    expect(isMisreadAsProject(String.raw`/home/u/back\slash/tsconfig.json`, '/')).toBe(true);
  });

  test('a backslash is not misread where it is the separator', () => {
    expect(isMisreadAsProject(String.raw`C:\u\app\tsconfig.json`, '\\')).toBe(false);
  });

  test('a path with none of the characters is not misread', () => {
    expect(isMisreadAsProject('/home/u/app v2/tsconfig.json', '/')).toBe(false);
  });
});
