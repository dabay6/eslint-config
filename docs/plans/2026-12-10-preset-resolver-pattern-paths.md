# Presets keep their tsconfig when its path has a pattern character: implementation plan

**Goal:** With a tsconfig path the import resolver would misread as a pattern, `withTypescript` and `withVue` give it relative to the working directory, so aliased imports resolve when ESLint runs from the project's folder or below it.

**Architecture:** Both presets write the resolver's `project` themselves today. One new internal function, `resolverProject` (src/preset-resolver.ts), now works it out for both, using the boundary factories' own `isMisreadAsProject` (src/boundaries-block.ts). Nothing else in either preset's setting changes.

**Spec:** docs/specs/2026-12-09-preset-resolver-pattern-paths-design.md

**Implements:** PRP-*

## Global constraints

- The change ships as a `fix:` commit, with no breaking-change marker.
- With a plain path, what each preset returns does not change (PRP-1).
- Only `project` changes: the setting stays an object, and no preset writes `tsconfig.configFile` (PRP-3).
- The boundary factories and `isMisreadAsProject` do not change.
- No new option and no new dependency.
- `__tests__/fixtures/glob-(v2)` gains no `tsconfig.json`: its boundary tests rely on there being none.

## Decisions made in this plan

Each is the session's call, on a point the spec leaves to the builder.

- **The function is `resolverProject(tsconfigRootDir)` in a new file, `src/preset-resolver.ts`.** It is internal: `src/index.ts` does not export it. `isMisreadAsProject` stays where it is.
- **`withTypescript` still reads the tsconfig by its own path.** Only the path given to the resolver goes through the new function.
- **A new fixture, `__tests__/fixtures/preset-glob-(v2)`.** Its alias is `~web/*`, which this repository's own tsconfig does not have, so that tsconfig can't be what resolves it.
- **The working directory is mocked,** as the boundary tests do, with ESLint's `cwd` set to the same folder. PRP-6 allows this.
- **The real-resolver test is in a file of its own,** `__tests__/preset-resolver-behavior.test.ts`. A second test there expects one `no-unresolved` error, so the first can't pass because the rule never ran.
- **The plan's code was tried before it was written here,** in a scratch copy outside the repository. Without the fix, five of the ten new tests failed, the real-resolver one among them. With it, the whole suite, the type check, the build, the lint and the spelling check passed.

## Review focus

None of these has a test in this plan, and each says why.

- **The plain-path tests assume a plain checkout.** In a clone of this repository under a folder named, say, `app-(v2)`, they fail, as existing boundary tests would. CI's path is plain.
- **A process that changes its working directory after loading the config** keeps the first relative path. The owner accepted this risk in the spec.
- **Windows paths.** On another drive, `path.relative` gives back the absolute path, which is misread too, so the preset writes what it writes today. CI runs on Linux only.
- **`withVue` is not linted with the real resolver.** PRP-6 asks for `withTypescript`; the settings test shows that both get the same `project`.

### Task 1: The presets' relative tsconfig path

**Implements:** PRP-1, PRP-2, PRP-3, PRP-4, PRP-5, PRP-6

**Test:** `node_modules/.bin/vitest run __tests__/preset-resolver.test.ts __tests__/preset-resolver-behavior.test.ts`

**Files:**

- Create: `__tests__/fixtures/preset-glob-(v2)/`, `__tests__/preset-resolver.test.ts`, `__tests__/preset-resolver-behavior.test.ts`
- Create: `src/preset-resolver.ts`
- Modify: `src/typescript.ts`, `src/vue.ts`, `.cspell/dabay6.txt`

**Interfaces:**

- Consumes: `isMisreadAsProject(file, separator?)` from `src/boundaries-block.ts`; `lintFixture(rootDir, overrideConfig, relPath)` from `__tests__/test-utils.ts`.
- Produces: `resolverProject(tsconfigRootDir: string)` from `src/preset-resolver.ts`, which returns the `project` string.

- [ ] **Step 1: Write the fixture and the failing tests**

```json path=__tests__/fixtures/preset-glob-(v2)/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "paths": { "~web/*": ["./packages/web/src/*"] }
  },
  "include": ["packages"]
}
```

```ts path=__tests__/fixtures/preset-glob-(v2)/packages/web/src/label.ts
export const label = 'label';
```

```ts path=__tests__/fixtures/preset-glob-(v2)/packages/web/src/good-alias.ts
// Resolves: the alias is in the tsconfig two folders up
// fallow-ignore-next-line unresolved-import
import { label } from '~web/label.ts';

export const title = label;
```

```ts path=__tests__/fixtures/preset-glob-(v2)/packages/web/src/bad-alias.ts
// UNRESOLVED: the alias is right, but no such file exists
// fallow-ignore-next-line unresolved-import
import { label } from '~web/missing.ts';

export const title: unknown = label;
```

```ts path=__tests__/preset-resolver.test.ts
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
```

```ts path=__tests__/preset-resolver-behavior.test.ts
import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';

import { withTypescript } from '@/typescript.ts';

import { lintFixture } from './test-utils.ts';

// Alone in its file: the resolver keeps the first tsconfig it falls back to for the life of the
// process, and Vitest runs each test file apart from the others.

const ROOT = fileURLToPath(new URL('./fixtures/preset-glob-(v2)', import.meta.url));
const PACKAGE = fileURLToPath(new URL('./fixtures/preset-glob-(v2)/packages/web', import.meta.url));

/** `import-x/no-unresolved` messages for `relPath`, linted from inside the package, two folders below the tsconfig. */
const unresolvedErrors = async (relPath: string) => {
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(PACKAGE);

  try {
    const overrideConfig = withTypescript({ tsconfigRootDir: ROOT }) as ESLint.Options['overrideConfig'];
    const messages = await lintFixture(PACKAGE, overrideConfig, relPath);

    const parseErrors = messages.filter((message) => {
      return message.fatal === true;
    });

    expect(parseErrors).toEqual([]);

    return messages.filter((message) => {
      return message.ruleId === 'import-x/no-unresolved';
    });
  } finally {
    cwd.mockRestore();
  }
};

test('resolves an aliased import from below a project folder with a pattern character in its name', async () => {
  expect(await unresolvedErrors('src/good-alias.ts')).toEqual([]);
});

test('still reports an aliased import of a file that does not exist', async () => {
  const messages = await unresolvedErrors('src/bad-alias.ts');

  expect(messages).toHaveLength(1);
  expect(messages[0].message).toContain('~web/missing.ts');
});
```

- [ ] **Step 2: Run the tests and see them fail**

```bash
node_modules/.bin/vitest run __tests__/preset-resolver.test.ts __tests__/preset-resolver-behavior.test.ts
```

Expected: 5 failed, 5 passed. `resolves an aliased import from below …` fails with one `import-x/no-unresolved` message. The other four are the two relative-path tests of each preset, which get the absolute path.

- [ ] **Step 3: Write the code**

```ts path=src/preset-resolver.ts
import path from 'node:path';

import { isMisreadAsProject } from './boundaries-block.ts';

/**
 * The `project` a preset gives the TypeScript import resolver: the
 * `tsconfig.json` in `tsconfigRootDir`. A path the resolver could misread as a
 * pattern ({@link isMisreadAsProject}) is given relative to the working
 * directory, which names no folder when that is the project's own or below it.
 *
 * It is never `tsconfig.configFile`, which the boundary factories use for such
 * paths: ESLint would merge that with a `project` in a consumer's own resolver
 * block, and the resolver throws on every file when it gets both.
 *
 * @param tsconfigRootDir - The folder holding the project's `tsconfig.json`.
 * @returns The relative path when only it is safe to give, else the path as it is.
 */
export const resolverProject = (tsconfigRootDir: string) => {
  const project = path.join(tsconfigRootDir, 'tsconfig.json');

  if (!isMisreadAsProject(project)) {
    return project;
  }

  const relative = path.relative(process.cwd(), project);

  return isMisreadAsProject(relative) ? project : relative;
};
```

```ts edit path=src/typescript.ts
<<<<<<< find
import { dabay6Plugin } from './plugin.ts';
=======
import { dabay6Plugin } from './plugin.ts';
import { resolverProject } from './preset-resolver.ts';
>>>>>>> replace
<<<<<<< find
            project: tsConfigFilePath,
=======
            project: resolverProject(tsconfigRootDir),
>>>>>>> replace
```

```ts edit path=src/vue.ts
<<<<<<< find
import path from 'node:path';
=======
>>>>>>> replace
<<<<<<< find
import { dabay6Plugin } from './plugin.ts';
=======
import { dabay6Plugin } from './plugin.ts';
import { resolverProject } from './preset-resolver.ts';
>>>>>>> replace
<<<<<<< find
            project: path.join(tsconfigRootDir, 'tsconfig.json'),
=======
            project: resolverProject(tsconfigRootDir),
>>>>>>> replace
```

`src/typescript.ts` already has two words the spelling dictionary lacks, and the check covers any file a change touches:

```txt edit path=.cspell/dabay6.txt
<<<<<<< find
matrixed
=======
matrixed
metacharacter
>>>>>>> replace
<<<<<<< find
tseslint
=======
tseslint
tsproject
>>>>>>> replace
```

- [ ] **Step 4: Run every check**

```bash
node_modules/.bin/vitest run
node_modules/.bin/tsc --noEmit
node_modules/.bin/tsup
node_modules/.bin/biome check .
node_modules/.bin/eslint .
```

Expected: each exits 0.

- [ ] **Step 5: Commit**

Format and check first, as the commit rules say (`yak stack format`, `yak stack check`).

```bash
git add src __tests__ .cspell/dabay6.txt
git commit -m "fix: resolve aliases in folders with special characters"
```

Expected: one commit.

### Task 2: The guide

**Implements:** PRP-7

**Test:** `grep -q '^## Folder names with special characters' site/guide/tsconfig-root-dir.md`

**Files:**

- Modify: `site/guide/tsconfig-root-dir.md`

**Interfaces:**

- Consumes: the behavior Task 1 builds.
- Produces: nothing another task uses.

- [ ] **Step 1: Add the section**

```md edit path=site/guide/tsconfig-root-dir.md
<<<<<<< find
invoke ESLint from anywhere but the project root.
=======
invoke ESLint from anywhere but the project root.

## Folder names with special characters

Import aliases resolve in a project whose path has `?`, `(`, `[` or `{` in it
(or, on Linux and macOS, a backslash in a folder's name) when ESLint runs from
the project's folder, or from below it with `tsconfigRootDir` set. A folder with
a literal `*` in its name is not supported: `import-x/no-unresolved` reports the
aliased imports there.

The aliases come from the `tsconfig.json` in `tsconfigRootDir`, not from one in
a package below it.
>>>>>>> replace
```

- [ ] **Step 2: Check it and commit**

```bash
node_modules/.bin/cspell --no-progress site/guide/tsconfig-root-dir.md
git add site/guide/tsconfig-root-dir.md
git commit -m "docs: say which folder names aliases resolve in"
```

Expected: no spelling issues, and one commit.
