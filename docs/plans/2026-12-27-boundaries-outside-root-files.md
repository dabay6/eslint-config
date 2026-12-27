# Boundary checks leave files outside the app alone: implementation plan

**Goal:** `withArchitecture` and `withModularity` stop reporting an app's imports of a neighboring package, every forbidden import inside the app is still reported, and the guide says what `ignore` and `rootDir` really take.

**Architecture:** All three boundary factories build their config block with the internal function `boundariesBlock` (src/boundaries-block.ts). It gets one new option, `insideRootOnly`, which `withArchitecture` and `withModularity` set and `withWorkspace` leaves off. With it, the block turns on the plugin's own setting for files outside the root and hands the plugin the real path of `rootDir`.

**Spec:** docs/specs/2026-12-26-boundaries-outside-root-files-design.md

**Implements:** OUT-1, OUT-2, OUT-2a, OUT-3, OUT-4, TST-1, TST-2, TST-2a, TST-2b, TST-3, TST-4, TST-5, DOC-1, DOC-2, DOC-3, DOC-3a, DOC-3b, DOC-4, REL-1, REL-2

## Global constraints

- What `withWorkspace` checks does not change; only its `ignore` wording does.
- `ignore` takes patterns for file paths. Import names in it stay unsupported, with no warning.
- The real path comes from `fs.realpathSync`, never from `fs.realpathSync.native`.
- `rootDir` is used as given for finding the tsconfig, for the resolver, and in the text of errors.
- The commit that changes the code is a `fix!` with a `BREAKING CHANGE:` note, so the release is 10.0.0. The owner decided this, which is the instruction the commit rules ask for before a breaking marker is used.

## Decisions

Each is the session's call.

- **One option on the shared block, `insideRootOnly`,** tells it which callers want the new behavior. It is optional and off by default, so `withWorkspace` and the block's own tests need no change for it.
- **The tests build their monorepo in a temporary folder** and remove it afterwards. A workspace link and a symlinked `rootDir` need symlinks, which are not worth committing.
- **One sample monorepo serves both factories.** A file in `src/store` that imports from `src/hooks/deep` is forbidden by both, so every test runs for both, also where the spec asks for one.
- **The guide gets two short sections on each page,** "Ignoring files" and "Monorepos"; `site/guide/workspace.md` gets the first only.

## Review focus

- **The checks go quiet instead of right.** Every way of writing `rootDir` has a test that a forbidden import is still reported: "still reports a forbidden import inside the app" in Task 1.
- **A folder whose name starts with the app's own,** such as `apps/web-old` beside `apps/web`. The plugin adds a slash to the root before comparing, so it counts as outside. Pinned by "says nothing about a folder whose name starts with the name of the app folder" in Task 1.
- **The new error hides behind the tsconfig one.** A `rootDir` that isn't there also has no tsconfig in it. Pinned by "throws for a rootDir that is not a folder" in Task 1, which passes a missing `tsconfigPath` too.

### Task 1: Check only imports inside `rootDir`

**Implements:** OUT-1, OUT-2, OUT-2a, OUT-3, OUT-4, TST-1, TST-2, TST-2a, TST-2b, TST-3, TST-4, TST-5, DOC-2, DOC-3b, DOC-4, REL-1, REL-2

**Test:** `npx vitest run __tests__/boundaries-outside-root.test.ts __tests__/boundaries-block.test.ts __tests__/architecture.test.ts __tests__/modularity.test.ts`

**Files:**
- Create: `__tests__/boundaries-outside-root.test.ts`
- Modify: `__tests__/architecture.test.ts`, `__tests__/modularity.test.ts`, `__tests__/boundaries-block.test.ts`
- Modify: `src/boundaries-block.ts`, `src/architecture.ts`, `src/modularity.ts`, `src/types/boundaries-block-options.type.ts`

**Interfaces:**
- Consumes: the plugin's settings `boundaries/flag-as-external` and `boundaries/root-path`; `lintBoundaries` and `expectDependencyViolation` from `__tests__/test-utils.ts`.
- Produces: `insideRootOnly?: boolean` on `BoundariesBlockOptions`, internal to the package. The public options of the three factories don't change.

- [ ] **Step 1: Write the failing tests**

```ts path=__tests__/boundaries-outside-root.test.ts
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
```

The tests that passed a made-up root to these two factories get a folder that exists, and the shared block's test gets a file path in `ignore` (TST-4).

```ts edit path=__tests__/architecture.test.ts
<<<<<<< find
type Selector = { captured?: Record<string, string>; type: string };
=======
type Selector = { captured?: Record<string, string>; type: string };

/** A folder that exists and has no tsconfig in it. */
const ROOT = import.meta.dirname;
>>>>>>> replace
<<<<<<< find
    const cfg = withArchitecture({ layers: { feature: { path: 'features/(*)/*' } }, rootDir: '/r' });
=======
    const cfg = withArchitecture({ layers: { feature: { path: 'features/(*)/*' } }, rootDir: ROOT });
>>>>>>> replace
<<<<<<< find
      layers: { hooks: { canImport: ['store', 'global'], path: 'hooks/**' } },
      rootDir: '/r',
=======
      layers: { hooks: { canImport: ['store', 'global'], path: 'hooks/**' } },
      rootDir: ROOT,
>>>>>>> replace
<<<<<<< find
      layers: { feature: { canImport: ['global'], encapsulated: true, path: 'features/(*)/*' } },
      rootDir: '/r',
=======
      layers: { feature: { canImport: ['global'], encapsulated: true, path: 'features/(*)/*' } },
      rootDir: ROOT,
>>>>>>> replace
<<<<<<< find
      layers: { feature: { path: 'features/(*)/*', siblings: true } },
      rootDir: '/r',
=======
      layers: { feature: { path: 'features/(*)/*', siblings: true } },
      rootDir: ROOT,
>>>>>>> replace
<<<<<<< find
    const cfg = withArchitecture({ rootDir: '/r' });
=======
    const cfg = withArchitecture({ rootDir: ROOT });
>>>>>>> replace
<<<<<<< find
      return withArchitecture({ layers: { x: { path: 'x/(*)/(*)/*' } }, rootDir: '/r' });
=======
      return withArchitecture({ layers: { x: { path: 'x/(*)/(*)/*' } }, rootDir: ROOT });
>>>>>>> replace
<<<<<<< find
      return withArchitecture({ layers: { x: { encapsulated: true, path: 'x/(*)/**' } }, rootDir: '/r' });
=======
      return withArchitecture({ layers: { x: { encapsulated: true, path: 'x/(*)/**' } }, rootDir: ROOT });
>>>>>>> replace
<<<<<<< find
      return withArchitecture({ layers: { x: { path: 'x/**', siblings: true } }, rootDir: '/r' });
=======
      return withArchitecture({ layers: { x: { path: 'x/**', siblings: true } }, rootDir: ROOT });
>>>>>>> replace
```

```ts edit path=__tests__/modularity.test.ts
<<<<<<< find
    const cfg = withModularity({ rootDir: '/r' });
=======
    const cfg = withModularity({ rootDir: ROOT });
>>>>>>> replace
```

```ts edit path=__tests__/boundaries-block.test.ts
<<<<<<< find
      ignore: ['@scope/**'],
=======
      ignore: ['src/generated/**'],
>>>>>>> replace
<<<<<<< find
    expect(block!.settings!['boundaries/ignore']).toEqual(['@scope/**']);
=======
    expect(block!.settings!['boundaries/ignore']).toEqual(['src/generated/**']);
>>>>>>> replace
```

- [ ] **Step 2: See the tests fail**

```sh
npx vitest run __tests__/boundaries-outside-root.test.ts
```

Expected: FAIL, 10 of the file's 27 tests: for each factory the two neighbor tests, the similar-name test and the two
`rootDir` error tests. The others pass today too, and guard against the checks going quiet.

- [ ] **Step 3: Write the code**

```ts edit path=src/types/boundaries-block-options.type.ts
<<<<<<< find
  /** Import patterns treated as external (`boundaries/ignore`). */
  ignore: string[];
=======
  /**
   * Patterns for the paths of files to skip (`boundaries/ignore`), relative to `rootDir`. Not import names. A
   * matching file is skipped both when it is imported and when it does the importing.
   */
  ignore: string[];
  /**
   * Whether imports of files outside `rootDir` go unchecked. `withArchitecture` and `withModularity` set it, because
   * another package's file can look like one of the app's own. `withWorkspace` does not. Default `false`.
   */
  insideRootOnly?: boolean;
>>>>>>> replace
<<<<<<< find
  /** Anchors `boundaries/root-path` (absolute). */
  rootDir: string;
=======
  /**
   * The folder patterns are relative to, as an absolute path. It becomes `boundaries/root-path`: its real path with
   * `insideRootOnly`, where it must be a folder on disk, and as given without.
   */
  rootDir: string;
>>>>>>> replace
```

```ts edit path=src/boundaries-block.ts
<<<<<<< find
/**
 * Characters that make the TypeScript resolver read a `project` path as a glob
=======
/**
 * The real path of `rootDir`, with every symlink followed and no `..` in it.
 *
 * The plugin decides what is outside the root by comparing the start of two
 * paths, and the resolver gives it real ones. A root written any other way would
 * put every file outside, and every check would go off without a message.
 * `fs.realpathSync.native` is not used: it may change the case of the path,
 * which the resolver leaves alone.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param rootDir - The folder to follow, as the user wrote it.
 * @returns The real path.
 * @throws {Error} When `rootDir` is not a folder on disk.
 */
const realRootDir = (factory: string, rootDir: string) => {
  if (fs.statSync(rootDir, { throwIfNoEntry: false })?.isDirectory() !== true) {
    throw new Error(
      `${factory}: \`rootDir\` is "${rootDir}", which is not a folder. ` +
        'It must be the root folder of the app, usually `import.meta.dirname`.'
    );
  }

  return fs.realpathSync(rootDir);
};

/**
 * Characters that make the TypeScript resolver read a `project` path as a glob
>>>>>>> replace
<<<<<<< find
 * misread its path as a pattern.
 *
 * @param options - Block name, calling factory, root dir, ignore patterns, pre-built elements/rules, and the tsconfig.
 * @returns A typescript-eslint flat-config array containing one block.
 * @throws {Error} When `tsconfigPath` names no file, or the resolver cannot load the tsconfig.
 */
=======
 * misread its path as a pattern.
 *
 * For {@link withArchitecture} and {@link withModularity}, which set
 * `insideRootOnly`, `boundaries/flag-as-external` leaves imports of files outside
 * the root unchecked, and `boundaries/root-path` is the real path of `rootDir`.
 * For {@link withWorkspace} the first is written out as off, because ESLint
 * merges the settings of all blocks and an earlier one may have turned it on,
 * and the second is `rootDir` as given.
 *
 * @param options - Block name, calling factory, root dir and whether to check only inside it, ignore patterns,
 * pre-built elements/rules, and the tsconfig.
 * @returns A typescript-eslint flat-config array containing one block.
 * @throws {Error} When `insideRootOnly` is set and `rootDir` is not a folder, `tsconfigPath` names no file, or the
 * resolver cannot load the tsconfig.
 */
>>>>>>> replace
<<<<<<< find
  ignore,
  name,
  rootDir,
  rules,
  tsconfigPath,
}: BoundariesBlockOptions): ConfigArray => {
=======
  ignore,
  insideRootOnly = false,
  name,
  rootDir,
  rules,
  tsconfigPath,
}: BoundariesBlockOptions): ConfigArray => {
  const rootPath = insideRootOnly ? realRootDir(factory, rootDir) : rootDir;
>>>>>>> replace
<<<<<<< find
      'boundaries/elements': elements,
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootDir,
=======
      'boundaries/elements': elements,
      'boundaries/flag-as-external': { outsideRootPath: insideRootOnly },
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootPath,
>>>>>>> replace
```

```ts edit path=src/architecture.ts
<<<<<<< find
 * imports written without an extension are checked like any other.
 *
=======
 * imports written without an extension are checked like any other. Imports of
 * files outside `rootDir` are not checked.
 *
>>>>>>> replace
<<<<<<< find
 * @throws {Error} When a layer is misconfigured, `tsconfigPath` names no file, or the resolver cannot load
 * the tsconfig.
=======
 * @throws {Error} When a layer is misconfigured, `rootDir` is not a folder, `tsconfigPath` names no file, or the
 * resolver cannot load the tsconfig.
>>>>>>> replace
<<<<<<< find
    factory: 'withArchitecture',
    ignore,
=======
    factory: 'withArchitecture',
    ignore,
    insideRootOnly: true,
>>>>>>> replace
```

```ts edit path=src/modularity.ts
<<<<<<< find
 * imports written without an extension are checked like any other.
 *
=======
 * imports written without an extension are checked like any other. Imports of
 * files outside `rootDir` are not checked.
 *
>>>>>>> replace
<<<<<<< find
 * @throws {Error} When `tsconfigPath` names no file, or the resolver cannot load the tsconfig.
=======
 * @throws {Error} When `rootDir` is not a folder, `tsconfigPath` names no file, or the resolver cannot load the
 * tsconfig.
>>>>>>> replace
<<<<<<< find
    factory: 'withModularity',
    ignore,
=======
    factory: 'withModularity',
    ignore,
    insideRootOnly: true,
>>>>>>> replace
```

- [ ] **Step 4: See the tests pass, then the whole suite**

```sh
npx vitest run __tests__/boundaries-outside-root.test.ts __tests__/boundaries-block.test.ts __tests__/architecture.test.ts __tests__/modularity.test.ts
```

Expected: PASS, 4 files and 69 tests.

```sh
npm run typecheck && npm run build && npm run lint && npm test
```

Expected: every one exits 0. The build comes before the lint because `eslint.config.mjs` reads `dist`.

- [ ] **Step 5: Format, check and commit**

```sh
yak stack format && yak stack check
```

Expected: no problem reported in the changed files.

Commit the task's files with this message, which release-please copies into the changelog:

```text
fix!: limit withArchitecture and withModularity to imports inside rootDir

* Stop taking a neighboring package's files for the app's own
* Keep the checks on when rootDir is a symlink or has .. in it
* Refuse a rootDir that is not a folder

BREAKING CHANGE: withArchitecture and withModularity no longer check
imports of files outside rootDir. When rootDir is the app's own root
folder, as with import.meta.dirname in the app's config, every check
inside the app stays.

Three setups change:

* One config with a block for each of several apps, and no files on
  them, now checks only the last app. Add files to what each factory
  returns, as in
  .map((block) => ({ ...block, files: ['apps/web/**'] })). The guide
  has the whole example, under Monorepos on the page Architectural
  boundaries.
* A rootDir that names a folder the app is not in now checks nothing.
  Set it to the app's own root folder.
* A rootDir that is not a folder is now an error when the config is
  built.
```

Expected: one commit, and the commit hooks pass.

### Task 2: Correct the guide and the option comments

**Implements:** DOC-1, DOC-2, DOC-3, DOC-3a, DOC-3b

**Test:** `grep -q '^## Monorepos' site/guide/boundaries.md && grep -q '^## Monorepos' site/guide/modularity.md && grep -q '^## Ignoring files' site/guide/workspace.md && ! grep -rniE 'import patterns' site/guide src/types && npx cspell --no-progress site/guide/boundaries.md site/guide/modularity.md site/guide/workspace.md src/types/with-architecture-options.type.ts src/types/with-modularity-options.type.ts src/types/with-workspace-options.type.ts`

**Files:**
- Modify: `site/guide/boundaries.md`, `site/guide/modularity.md`, `site/guide/workspace.md`
- Modify: `src/types/with-architecture-options.type.ts`, `src/types/with-modularity-options.type.ts`, `src/types/with-workspace-options.type.ts`

**Interfaces:**
- Consumes: the behavior and the error text of Task 1.
- Produces: the anchors `#ignoring-files` and `#monorepos` on the guide pages. No code changes, only comments.

- [ ] **Step 1: See the check fail**

Run the task's Test line. Expected: FAIL, because neither page has a "Monorepos" section yet.

- [ ] **Step 2: Write the guide pages**

````md edit path=site/guide/boundaries.md
<<<<<<< find
and take a `rootDir` (usually `import.meta.dirname`) to anchor path matching when
ESLint runs from a monorepo root.
=======
and take a `rootDir`, the app's own root folder, usually `import.meta.dirname`.
Imports of files outside that folder are not checked.
>>>>>>> replace
<<<<<<< find
| `rootDir` | the project's root folder, usually `import.meta.dirname`; layer patterns and the default tsconfig are found under it (required) |
=======
| `rootDir` | the app's own root folder, usually `import.meta.dirname`; layer patterns and the default tsconfig are found under it, and imports of files outside it are not checked (required). See [Monorepos](#monorepos) |
>>>>>>> replace
<<<<<<< find
| `ignore` | import patterns boundaries treats as external. Default `[]` |
=======
| `ignore` | patterns for the paths of files to skip, relative to `rootDir`, such as `src/generated/**`; not import names. A matching file is skipped both when it is imported and when it does the importing. Default `[]`. See [Ignoring files](#ignoring-files) |
>>>>>>> replace
<<<<<<< find
## Resolving imports

The plugin can only check an import once it knows which file the import points
=======
## Ignoring files

`ignore` matches file paths, never the name an import is written with: to skip
what `@/generated/api.ts` points at, write `src/generated/**`.

A file outside `rootDir` is matched by its whole path, so its pattern starts
with `**/`, as in `**/packages/core/**`. You need one only when this config also
lints that file, since imports of files outside `rootDir` are not checked
anyway. Such a pattern matches nothing when a folder on the file's path has a
name that starts with a dot.

## Monorepos

- **Another package needs no `ignore`.** With `rootDir` at the app's own root
  folder, the app's imports of the monorepo's other packages are not checked,
  whatever folders those packages have. With `rootDir` at the monorepo's root,
  another package's files can be taken for the app's.
- **An app at the monorepo's root.** When the app's own root folder is the
  monorepo's root and the packages are in a folder below it, list that folder:
  `ignore: ['packages/**']`.
- **One config for several apps.** Add one block per app, each with its own
  `rootDir` and with `files` limiting it to that app. Without `files`, only the
  last block's app is checked. The factories have no `files` option, so add it to
  what they return:

  ```js
  export default [
    ...withArchitecture({ rootDir: `${import.meta.dirname}/apps/web` }).map((block) => {
      return { ...block, files: ['apps/web/**'] };
    }),
    ...withArchitecture({ rootDir: `${import.meta.dirname}/apps/admin` }).map((block) => {
      return { ...block, files: ['apps/admin/**'] };
    }),
  ];
  ```

## Resolving imports

The plugin can only check an import once it knows which file the import points
>>>>>>> replace
<<<<<<< find
- **Errors.** A `tsconfigPath` that names no file is an error when the config is
  built. `tsconfigPath` names one file, so a folder or a glob pattern is an
  error too. A tsconfig the resolver cannot load is also an error: one cut off
  mid-file, or one whose `extends` file is missing.
=======
- **Errors.** A `rootDir` that is not a folder is an error when the config is
  built, and so is a `tsconfigPath` that names no file. `tsconfigPath` names one
  file, so a folder or a glob pattern is an error too. A tsconfig the resolver
  cannot load is also an error: one cut off mid-file, or one whose `extends` file
  is missing.
>>>>>>> replace
````

````md edit path=site/guide/modularity.md
<<<<<<< find
| `rootDir` | the project's root folder, usually `import.meta.dirname`; module patterns and the default tsconfig are found under it (required) |
=======
| `rootDir` | the app's own root folder, usually `import.meta.dirname`; module patterns and the default tsconfig are found under it, and imports of files outside it are not checked (required). See [Monorepos](#monorepos) |
>>>>>>> replace
<<<<<<< find
| `ignore` | import patterns boundaries treats as external. Default `[]` |
=======
| `ignore` | patterns for the paths of files to skip, relative to `rootDir`, such as `src/generated/**`; not import names. A matching file is skipped both when it is imported and when it does the importing. Default `[]`. See [Ignoring files](#ignoring-files) |
>>>>>>> replace
<<<<<<< find
## Resolving imports

The plugin can only check an import once it knows which file the import points
=======
## Ignoring files

`ignore` matches file paths, never the name an import is written with: to skip
what `@/generated/api.ts` points at, write `src/generated/**`.

A file outside `rootDir` is matched by its whole path, so its pattern starts
with `**/`, as in `**/packages/core/**`. You need one only when this config also
lints that file, since imports of files outside `rootDir` are not checked
anyway. Such a pattern matches nothing when a folder on the file's path has a
name that starts with a dot.

## Monorepos

Here "the app" is the project whose folders are checked, also when it is a
package.

- **Another package needs no `ignore`.** With `rootDir` at the app's own root
  folder, the app's imports of the monorepo's other packages are not checked,
  whatever folders those packages have. With `rootDir` at the monorepo's root,
  another package's files can be taken for the app's.
- **An app at the monorepo's root.** When the app's own root folder is the
  monorepo's root and the packages are in a folder below it, list that folder:
  `ignore: ['packages/**']`.
- **One config for several apps.** Add one block per app, each with its own
  `rootDir` and with `files` limiting it to that app. Without `files`, only the
  last block's app is checked. The factories have no `files` option, so add it to
  what they return:

  ```js
  export default [
    ...withModularity({ rootDir: `${import.meta.dirname}/apps/api` }).map((block) => {
      return { ...block, files: ['apps/api/**'] };
    }),
    ...withModularity({ rootDir: `${import.meta.dirname}/apps/jobs` }).map((block) => {
      return { ...block, files: ['apps/jobs/**'] };
    }),
  ];
  ```

## Resolving imports

The plugin can only check an import once it knows which file the import points
>>>>>>> replace
<<<<<<< find
- **Errors.** A `tsconfigPath` that names no file is an error when the config is
  built. `tsconfigPath` names one file, so a folder or a glob pattern is an
  error too. A tsconfig the resolver cannot load is also an error: one cut off
  mid-file, or one whose `extends` file is missing.
=======
- **Errors.** A `rootDir` that is not a folder is an error when the config is
  built, and so is a `tsconfigPath` that names no file. `tsconfigPath` names one
  file, so a folder or a glob pattern is an error too. A tsconfig the resolver
  cannot load is also an error: one cut off mid-file, or one whose `extends` file
  is missing.
>>>>>>> replace
````

```md edit path=site/guide/workspace.md
<<<<<<< find
| `ignore` | import patterns boundaries treats as external. Default `[]` |
=======
| `ignore` | patterns for the paths of files to skip, relative to `rootDir`, such as `packages/legacy/**`; not import names. A matching file is skipped both when it is imported and when it does the importing. Default `[]`. See [Ignoring files](#ignoring-files) |
>>>>>>> replace
<<<<<<< find
> mapping — plain Node/TS module resolution already lands inside the same
> package.
=======
> mapping — plain Node/TS module resolution already lands inside the same
> package.

## Ignoring files

`ignore` matches file paths, never the name an import is written with: to skip
the package `@acme/legacy`, write `packages/legacy/**`.

- **`rootDir` has to be a real path** for a relative pattern to match: one with
  no symlink and no `..` in it. `import.meta.dirname` is one. For a folder above
  the config, use `path.resolve(import.meta.dirname, '..')`, not a string with
  `..` in it.
- **A file outside `rootDir`** is matched by its whole path, so its pattern
  starts with `**/`. Such a pattern matches nothing when a folder on that path
  has a name that starts with a dot.
>>>>>>> replace
```

- [ ] **Step 3: Write the option comments**

```ts edit path=src/types/with-architecture-options.type.ts
<<<<<<< find
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
=======
  /**
   * Patterns for the paths of files to skip, relative to `rootDir`, such as `src/generated/**`. Not import names. A
   * matching file is skipped both when it is imported and when it does the importing. Default `[]`.
   */
  ignore?: string[];
>>>>>>> replace
<<<<<<< find
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
=======
  /** The app's own root folder (e.g. `import.meta.dirname`). Imports of files outside it are not checked. */
  rootDir: string;
>>>>>>> replace
```

```ts edit path=src/types/with-modularity-options.type.ts
<<<<<<< find
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
=======
  /**
   * Patterns for the paths of files to skip, relative to `rootDir`, such as `src/generated/**`. Not import names. A
   * matching file is skipped both when it is imported and when it does the importing. Default `[]`.
   */
  ignore?: string[];
  /** The app's own root folder (e.g. `import.meta.dirname`). Imports of files outside it are not checked. */
  rootDir: string;
>>>>>>> replace
```

```ts edit path=src/types/with-workspace-options.type.ts
<<<<<<< find
  /** Import patterns treated as external (boundaries ignores them). Default `[]`. */
  ignore?: string[];
=======
  /**
   * Patterns for the paths of files to skip, relative to `rootDir`, such as `packages/legacy/**`. Not import names. A
   * matching file is skipped both when it is imported and when it does the importing. Relative patterns need a
   * `rootDir` with no symlink and no `..` in it. Default `[]`.
   */
  ignore?: string[];
>>>>>>> replace
```

- [ ] **Step 4: See the check pass**

Run the task's Test line. Expected: PASS: no "import patterns" left, and cspell reports `Issues found: 0 in 0 files`.

- [ ] **Step 5: Format, check and commit**

```sh
npm run typecheck && npm run build && npm run lint && yak stack format && yak stack check
```

Expected: every one exits 0, with no problem reported in the changed files.

```sh
git add site/guide src/types && git commit -m "docs: say what ignore and rootDir take in the boundary factories"
```

Expected: one commit, and the commit hooks pass.

### Task 3: Live check

**Implements:** OUT-1, OUT-2, OUT-2a, REL-1

**Check:** In a small monorepo made for the purpose, with an app and a neighboring package that has the same folder names, the built package is installed and `npx eslint .` runs in the app. With the released 9.8.2 it reports the app's import of the neighbor and the app's own forbidden import; with this branch it reports only the app's own. The same holds with `withModularity` in place of `withArchitecture`. With `rootDir` set to a folder that doesn't exist, ESLint stops with an error that names the factory, `rootDir` and the path. The guide's example for several apps in one config, copied as it stands, reports a forbidden import in both apps. On the built docs site, the pages for the three factories show the new sections, and their links work. After the merge, the release pull request that release-please opens proposes 10.0.0 and lists the three setups that change under its breaking changes.
