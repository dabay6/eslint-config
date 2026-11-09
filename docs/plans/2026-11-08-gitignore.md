# Respect the project .gitignore in the global ignores: implementation plan

**Goal:** Add the project root's `.gitignore` to the global ignores of every `withBase` preset, on by
default with a `gitignore: false` way out, as one breaking release that also raises the ESLint floor to
10.4.

**Architecture:** A new module, `src/gitignore.ts`, reads `<tsconfigRootDir>/.gitignore` with
`includeIgnoreFile` from `eslint/config`, anchored at that folder through the block's `basePath`, and
returns zero or one global-ignores block named `dabay6/gitignore`. `withBase` puts that block before its
hard-coded `enterprise/ignores` block, which gains `**/.git/` and `**/node_modules/`, so no `!` line in
a `.gitignore` can un-ignore what the package ignores. `withTypescript` passes the new option down; the
other factories already pass their options to it.

**Spec:** docs/specs/2026-11-08-antfu-rules-and-rule-docs-design.md

**Implements:** IGN-1, IGN-3 to IGN-12

This is the third of the spec's four plans (STK-1). It ships as pull request 3, from its own branch,
`feat/gitignore`, stacked on pull request 2's `feat/import-path-rules`. IGN-2 is replaced by IGN-11 (the
spec's amendment of 2026-11-09), so this plan implements IGN-11 in its place.

## Global constraints

- Pull request 3 is a major release: its commit is `feat!:` with a `BREAKING CHANGE:` footer (STK-2)
  holding the migration note IGN-10 and IGN-12 describe.
- It merges with a merge commit, after pull request 2's release-please release pull request has merged
  (STK-2a).
- Before it is stacked on, it passes `npm run typecheck`, `npm test`, `npm run build`,
  `npm run typecheck:dist`, `npm run lint`, `npm run check:dist` and CI's commitlint job (STK-3). From
  this pull request on, the repository lints itself with its own `.gitignore` in force.
- The project root is `tsconfigRootDir`, default `process.cwd()` (IGN-1).
- Only the root `.gitignore` is read (IGN-4).
- The `eslint` peer range becomes `>=10.4 <11` (IGN-12).

## Decisions

- **The code lives in `src/gitignore.ts`** (my call), beside `src/test-globs.ts` and the other
  single-purpose modules, so `withBase` gains one spread line rather than a try/catch.
- **Anchoring (IGN-6, IGN-11):** `includeIgnoreFile(file, { gitignoreResolution: true })` sets the block's
  `basePath` to the folder that holds the file. I checked it with ESLint 10.6 before writing this plan:
  with the config in `pkg/` and the `.gitignore` one folder up, `/pkg/out` ignored `pkg/out/a.js` and not
  `pkg/ok.js`; with the config in the root and the `.gitignore` in `sub/`, `/out` ignored `sub/out/a.js`
  and not `out/a.js`. A CRLF line was read correctly.
- **Which errors are skipped (IGN-3):** `ENOENT` only. It covers both a missing `.gitignore` and a
  missing `tsconfigRootDir`. Every other error is rethrown as
  `[@dabay6/eslint-config] Could not read <path>`, with the original error as its `cause`.
- **A `.gitignore` with no patterns** (empty, or only comments) gives no block, so the config holds no
  empty `ignores` block. ESLint accepts one, so this only keeps the config inspector's list clean.
- **Block name:** `dabay6/gitignore` (my call), matching the `dabay6/` names of the package's other
  blocks.
- **The hard-coded list** gains `**/.git/` and `**/node_modules/` (IGN-5), placed in the list's
  alphabetical order.
- **README placement (IGN-9, IGN-12):** a `gitignore` section under "Per-consumer configuration", right
  after `overrides`; the requirements note under "Install" states the 10.4 floor.
- **The history note says "New in v9."** Pull request 2 releases 8.0.0, and this major is 9.0.0.
- **One task.** The option, the block, the peer range and the README ship in one `feat!` commit, so the
  release notes carry one migration note for the whole change.
- **Branch name:** `feat/gitignore` (left to the builder by the spec).

## Review focus

- **A consumer on ESLint 10.0 to 10.3.** `eslint/config` has no `includeIgnoreFile` there, so importing
  the package fails at load. The peer range (IGN-12) makes npm warn or fail at install; nothing in the
  tests runs an older ESLint. Pinned by: the peer range and the migration note only.
- **Global-ignore order across blocks with different `basePath`s.** The IGN-5 guarantee depends on ESLint
  applying the `dabay6/gitignore` block (anchored at `tsconfigRootDir`) before `enterprise/ignores`
  (anchored at the config file's folder). Pinned by the `!dist` / `!node_modules` test.
- **The repository's own lint.** `eslint.config.mjs` uses the `typescript` preset with the default
  `tsconfigRootDir`, so the repository's `.gitignore` now applies to its own lint. It lists only
  `node_modules`, `dist`, logs and tool folders, none of which hold source. Pinned by Step 7's
  `npm run lint`.
- **Windows paths.** `includeIgnoreFile` needs an absolute path; the module resolves `tsconfigRootDir`
  first. The tests use `fs.realpathSync` on the temporary folder so a short 8.3 name can't make two
  spellings of one path.

### Task 1: Read the root .gitignore into the global ignores

**Implements:** IGN-1, IGN-3, IGN-4, IGN-5, IGN-6, IGN-7, IGN-8, IGN-9, IGN-10, IGN-11, IGN-12

**Test:** `npx vitest run __tests__/gitignore.test.ts`

**Files:**
- Create: `src/gitignore.ts`
- Modify: `src/base.ts`
- Modify: `src/types/with-base-options.type.ts`
- Modify: `src/typescript.ts`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `README.md`
- Test: `__tests__/gitignore.test.ts`

**Interfaces:**
- Consumes: `includeIgnoreFile` from `eslint/config` (ESLint 10.4 and later).
- Produces: `gitignoreBlocks(rootDir)`, the `gitignore?: boolean` option on `WithBaseOptions` (and so on
  every factory's options), and a `dabay6/gitignore` block before `enterprise/ignores`.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/gitignore.test.ts
import { ESLint } from 'eslint';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';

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
    warn.mockRestore();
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
```

- [ ] **Step 2: Run it and watch it fail**

```bash
npx vitest run __tests__/gitignore.test.ts
```

Expected: the tests that expect a `.gitignore` pattern to be ignored fail (nothing reads the file yet),
the "cannot be read" test fails (nothing throws), and the `!dist` test fails (there is no
`dabay6/gitignore` block). The "missing .gitignore" and "below the config folder" `false` checks pass on
their own, but each of those tests has a failing check or passes, which is fine: the run as a whole
fails.

- [ ] **Step 3: Write the module**

```ts path=src/gitignore.ts
import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import { type Config, includeIgnoreFile } from 'eslint/config';
import path from 'node:path';

/** The name of the config block that holds the project's `.gitignore` patterns. */
const GITIGNORE_BLOCK_NAME = 'dabay6/gitignore';

/**
 * Reads an ignore file into a global-ignores block anchored at the file's folder.
 *
 * @param file - The absolute path of the ignore file
 * @returns The block, or undefined when the file or its folder does not exist
 * @throws {Error} When the file exists but can't be read, with its path in the message
 */
const readIgnoreFile = (file: string): Config | undefined => {
  try {
    return includeIgnoreFile(file, { gitignoreResolution: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw new Error(`[@dabay6/eslint-config] Could not read ${file}`, { cause: error });
  }
};

/**
 * The global-ignores block for the `.gitignore` in `rootDir`. Its patterns match relative to
 * `rootDir`, as git reads them, wherever the consumer's `eslint.config.*` sits. Only that one file is
 * read: nested `.gitignore` files and `.git/info/exclude` are not.
 *
 * @param rootDir - The project root (`tsconfigRootDir`)
 * @returns One block, or none when the file is missing or has no patterns
 * @throws {Error} When the file exists but can't be read, with its path in the message
 */
export const gitignoreBlocks = (rootDir: string): FlatConfig.Config[] => {
  const block = readIgnoreFile(path.join(path.resolve(rootDir), '.gitignore'));
  const ignores = block?.ignores ?? [];

  return ignores.length === 0 ? [] : [{ basePath: block?.basePath, ignores, name: GITIGNORE_BLOCK_NAME }];
};
```

- [ ] **Step 4: Add the option and wire the block into `withBase`**

```ts edit path=src/types/with-base-options.type.ts
<<<<<<< find
  formatter?: 'biome';
=======
  formatter?: 'biome';
  /**
   * Add the patterns of the `.gitignore` in `tsconfigRootDir` to the global ignores, matched relative
   * to that folder (default `true`). Only that one file is read: not nested `.gitignore` files, not
   * `.git/info/exclude`. The block comes before the package's own ignore list, so a `!` line can't
   * bring back `dist`, `coverage`, `node_modules` or the rest. Set `false` to lint the files the
   * `.gitignore` lists.
   */
  gitignore?: boolean;
>>>>>>> replace
```

```ts edit path=src/base.ts
<<<<<<< find
import { biomeCompat } from './biome-compat.ts';
=======
import { biomeCompat } from './biome-compat.ts';
import { gitignoreBlocks } from './gitignore.ts';
>>>>>>> replace
<<<<<<< find
export const withBase = ({
  formatter,
  idLength,
=======
export const withBase = ({
  formatter,
  gitignore = true,
  idLength,
>>>>>>> replace
<<<<<<< find
  return tseslint.config(
    // setup global ignores
    {
      ignores: [
        '**/__mocks__',
        '**/.history',
=======
  return tseslint.config(
    // The project's own .gitignore, before the hard-coded list below: a `!` line in it can un-ignore
    // only what it ignores itself, never what the hard-coded list ignores.
    ...(gitignore ? gitignoreBlocks(tsconfigRootDir) : []),
    // setup global ignores
    {
      ignores: [
        '**/__mocks__',
        '**/.git/',
        '**/.history',
>>>>>>> replace
<<<<<<< find
        '**/eslint.config.mjs',
        '**/postcss.config.mjs',
=======
        '**/eslint.config.mjs',
        '**/node_modules/',
        '**/postcss.config.mjs',
>>>>>>> replace
```

- [ ] **Step 5: Pass the option down from `withTypescript`**

```ts edit path=src/typescript.ts
<<<<<<< find
export const withTypescript = ({
  formatter,
  idLength,
=======
export const withTypescript = ({
  formatter,
  gitignore,
  idLength,
>>>>>>> replace
<<<<<<< find
    ...withBase({
      formatter,
      idLength,
=======
    ...withBase({
      formatter,
      gitignore,
      idLength,
>>>>>>> replace
```

- [ ] **Step 6: Run the test and watch it pass**

```bash
npx vitest run __tests__/gitignore.test.ts
```

Expected: all 10 tests pass.

- [ ] **Step 7: Raise the ESLint floor and document the option**

```json edit path=package.json
<<<<<<< find
  "peerDependencies": {
    "eslint": ">=10 <11",
=======
  "peerDependencies": {
    "eslint": ">=10.4 <11",
>>>>>>> replace
```

```json edit path=package-lock.json
<<<<<<< find
      "peerDependencies": {
        "eslint": ">=10 <11",
=======
      "peerDependencies": {
        "eslint": ">=10.4 <11",
>>>>>>> replace
```

````md edit path=README.md
<<<<<<< find
> **ESLint 10 required (v2.0.0+).** This package requires ESLint 10
> (`peerDependencies: "eslint": ">=10 <11"`). ESLint 9 support was dropped in
> v2.0.0 (breaking change). If you are still on ESLint 9, pin
> `@dabay6/eslint-config@^1`.
=======
> **ESLint 10.4 or later required (v9.0.0+).** This package requires ESLint 10.4
> (`peerDependencies: "eslint": ">=10.4 <11"`): v9.0.0 raised the floor from 10.0
> for the `.gitignore` support, which uses ESLint's own `includeIgnoreFile`. ESLint 9
> support was dropped in v2.0.0 (breaking change). If you are still on ESLint 9, pin
> `@dabay6/eslint-config@^1`.
>>>>>>> replace
<<<<<<< find
### `idLength` — tune the `id-length` rule
=======
### `gitignore` — skip what your `.gitignore` lists

New in v9. `withBase`, and every factory built on it, reads the `.gitignore` in `tsconfigRootDir` (by
default the working directory) and adds its patterns to the global ignores, as the `dabay6/gitignore`
block. The patterns match relative to the folder that holds the file, as git reads them, even when that
folder is above or below the folder that holds your `eslint.config.*` (the usual case in a monorepo).
Only that one file is read: nested `.gitignore` files and `.git/info/exclude` are not. A missing
`.gitignore` is skipped; one that exists but can't be read throws, with its path.

The block comes before the package's own ignore list (`enterprise/ignores`, which holds `dist`,
`coverage`, `node_modules`, `.git` and the rest), so a `!` line in your `.gitignore` can't bring back
anything that list ignores. A `!` line also can't bring back a file inside a folder the `.gitignore`
ignores as a whole (`build/`), as in git itself; use `gitignore: false` then.

To lint the files your `.gitignore` lists, turn it off:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ gitignore: false });
```

With a preset, append a global-ignores block with a `!` pattern for each file you want linted again
(here the `.gitignore` lists `*.gen.ts`):

```js
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, { ignores: ['!src/api.gen.ts'] }];
```

### `idLength` — tune the `id-length` rule
>>>>>>> replace
````

- [ ] **Step 8: Run every check STK-3 names**

```bash
npm run typecheck && npm test && npm run build && npm run typecheck:dist && npm run lint && npm run check:dist
```

Expected: each exits 0, and `check:dist` prints `dist check passed`. `npm run lint` now runs with the
repository's own `.gitignore` in force and reports nothing.

- [ ] **Step 9: Commit, with the migration note**

```bash
git add src/gitignore.ts src/base.ts src/types/with-base-options.type.ts src/typescript.ts package.json package-lock.json README.md __tests__/gitignore.test.ts
git commit -F - <<'EOF'
feat!: skip the files the project gitignore lists

* Read the root .gitignore into the global ignores of every
  preset, matched relative to its own folder
* Add a gitignore option to turn it off
* Keep dist, coverage, node_modules and .git ignored even when
  a gitignore line tries to bring them back

BREAKING CHANGE: files that the project's root .gitignore lists are
no longer linted, and ESLint 10.4 is now the minimum (the eslint peer
range is ">=10.4 <11").

This can fail a lint run in two ways:

* A file named on the command line that is now ignored gets
  ESLint's "file ignored" warning, which --max-warnings 0 makes
  fatal.
* A folder argument whose files are all now ignored is a fatal
  "all files matched are ignored" error.

To lint those files again with a factory, pass gitignore: false:
withTypescript({ gitignore: false }). With a preset, append a
global-ignores block with a ! pattern for each file:
[...dabay6.configs.typescript, { ignores: ['!src/api.gen.ts'] }].
EOF
git log -1 --pretty=%B | npx commitlint
```

Expected: the commit hooks pass, the commit is made, and commitlint prints no problems.

- [ ] **Step 10: Push and open the pull request**

```bash
git push -u origin feat/gitignore
```

Expected: the branch is pushed. Then open the pull request against `feat/import-path-rules` the way the
project does (the pre-PR review, then `hsp-dev-os gh pr create ... --yes`), with the plan's amendments
and rulings in its body. It merges after pull request 2 and its release pull request.
