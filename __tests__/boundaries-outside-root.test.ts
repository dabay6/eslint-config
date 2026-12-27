import type { ESLint } from 'eslint';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parser } from 'typescript-eslint';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { withArchitecture } from '@/architecture.ts';
import { withModularity } from '@/modularity.ts';
import { withWorkspace } from '@/workspace.ts';

import { expectDependencyViolation, lintBoundaries } from './test-utils.ts';

/** The monorepo every test lints: two apps with the same files, and the packages `core` and `ui`. */
const MONOREPO = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'dabay6-outside-root-')));
const WEB = path.join(MONOREPO, 'apps/web');
/** A symlink to {@link WEB}. */
const WEB_LINK = path.join(MONOREPO, 'web-link');

/**
 * One app's files. Both factories forbid a file in `src/store` to import from `src/hooks/deep`: for
 * `withArchitecture` it is the layer `hooks`, for `withModularity` a private folder of another module.
 * The neighbor `core` has a folder with the same name.
 */
const APP_FILES = {
  'src/hooks/deep/use-count.ts': 'export const useCount = 1;\n',
  'src/store/bad.ts': 'import { useCount } from "../hooks/deep/use-count.ts";\n\nexport const bad = useCount;\n',
  'src/store/by-alias.ts': 'import { core } from "@core/hooks/deep/core.ts";\n\nexport const byAlias = core;\n',
  'src/store/by-link.ts': 'import { core } from "@acme/core/src/hooks/deep/core.ts";\n\nexport const byLink = core;\n',
  'src/store/by-similar-name.ts':
    'import { old } from "../../../web-old/src/hooks/deep/old.ts";\n\nexport const bySimilarName = old;\n',
  'tsconfig.json': '{ "compilerOptions": { "paths": { "@core/*": ["../../packages/core/src/*"] } } }\n',
};

const PACKAGE_FILES = {
  'apps/web-old/src/hooks/deep/old.ts': 'export const old = 1;\n',
  'packages/core/bad.ts': 'import { ui } from "../ui/index.ts";\n\nexport const bad = ui;\n',
  'packages/core/src/hooks/deep/core.ts': 'export const core = 1;\n',
  'packages/ui/index.ts': 'export const ui = 1;\n',
};

/** Write `files`, given as path and content, below `root`. */
const write = (root: string, files: Record<string, string>) => {
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, file);

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
};

/** `boundaries/*` messages for `relPath`, linted from `cwd` with `blocks` and a parser. */
const errorsOf = async (cwd: string, blocks: unknown[], relPath: string) => {
  const overrideConfig = [
    { files: ['**/*.ts'], languageOptions: { parser } },
    ...blocks,
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(cwd, overrideConfig, relPath);
};

beforeAll(() => {
  write(MONOREPO, PACKAGE_FILES);

  for (const app of ['web', 'admin']) {
    const root = path.join(MONOREPO, 'apps', app);

    write(root, APP_FILES);
    fs.mkdirSync(path.join(root, 'node_modules/@acme'), { recursive: true });
    fs.symlinkSync(path.join(MONOREPO, 'packages/core'), path.join(root, 'node_modules/@acme/core'), 'dir');
  }

  fs.symlinkSync(WEB, WEB_LINK, 'dir');
});

afterAll(() => {
  fs.rmSync(MONOREPO, { recursive: true });
});

describe.each([
  ['withArchitecture', withArchitecture],
  ['withModularity', withModularity],
])('%s and files outside rootDir', (name, factory) => {
  test.each([
    ['a tsconfig alias', 'src/store/by-alias.ts'],
    ['a workspace link', 'src/store/by-link.ts'],
  ])('says nothing about a neighbor imported through %s', async (_way, file) => {
    expect(await errorsOf(WEB, factory({ rootDir: WEB }), file)).toEqual([]);
  });

  test('says nothing about a folder whose name starts with the name of the app folder', async () => {
    expect(await errorsOf(WEB, factory({ rootDir: WEB }), 'src/store/by-similar-name.ts')).toEqual([]);
  });

  test.each([
    ['as the real path', WEB, WEB],
    ['through a symlink', WEB_LINK, WEB],
    ['with .. in it', `${WEB}/src/..`, WEB],
    ['as the real path, with ESLint run through a symlink', WEB, WEB_LINK],
    ['through a symlink, with ESLint run through it too', WEB_LINK, WEB_LINK],
  ])('still reports a forbidden import inside the app: rootDir %s', async (_written, rootDir, cwd) => {
    expectDependencyViolation(await errorsOf(cwd, factory({ rootDir }), 'src/store/bad.ts'));
  });

  test.each([
    ['missing', path.join(MONOREPO, 'apps/missing')],
    ['a file', path.join(WEB, 'tsconfig.json')],
  ])('throws for a rootDir that is not a folder: %s', (_what, rootDir) => {
    const build = () => {
      return factory({ rootDir, tsconfigPath: 'tsconfig.missing.json' });
    };

    expect(build).toThrow(`${name}: \`rootDir\` is "${rootDir}", which is not a folder.`);
  });

  test('checks every app of one config when each block has its own files', async () => {
    const blocks = ['web', 'admin'].flatMap((app) => {
      return factory({ rootDir: `${MONOREPO}/apps/${app}` }).map((block) => {
        return { ...block, files: [`apps/${app}/**`] };
      });
    });

    expectDependencyViolation(await errorsOf(MONOREPO, blocks, 'apps/web/src/store/bad.ts'));
    expectDependencyViolation(await errorsOf(MONOREPO, blocks, 'apps/admin/src/store/bad.ts'));
  });

  test.each([
    ['importing', 'src/store/**'],
    ['imported', 'src/hooks/**'],
  ])('an ignore pattern relative to rootDir skips the %s file', async (_role, ignore) => {
    expect(await errorsOf(WEB, factory({ ignore: [ignore], rootDir: WEB }), 'src/store/bad.ts')).toEqual([]);
  });
});

describe('withWorkspace after withArchitecture', () => {
  test('still reports a forbidden import between packages with .. in its rootDir', async () => {
    const blocks = [
      ...withArchitecture({ rootDir: MONOREPO }),
      ...withWorkspace({ graph: { core: [], ui: [] }, rootDir: `${MONOREPO}/apps/..` }),
    ];

    expectDependencyViolation(await errorsOf(MONOREPO, blocks, 'packages/core/bad.ts'));
  });
});
