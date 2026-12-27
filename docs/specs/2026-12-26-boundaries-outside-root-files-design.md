# Boundary checks leave files outside the app alone

**Status:** draft.

**Work item:** `2026-12-27-boundaries-outside-root-files`, on the branch `feat/boundaries-outside-root-files`. It
answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, not by the owner.
- **The boundary factories:** `withArchitecture`, `withModularity` and `withWorkspace`, exported by this package.
  Each returns a config block that checks which folder may import which. The first two check the folders inside one
  app; `withWorkspace` checks the packages of a monorepo against each other.
- **The plugin:** `eslint-plugin-boundaries` 6.0.2, which does the checking, through its rule
  `boundaries/dependencies`. It reads its options from the ESLint `settings` whose names start with `boundaries/`.
- **The resolver:** `eslint-import-resolver-typescript`, which tells the plugin which file an import points at.
- **A layer** is a kind of folder in the graph `withArchitecture` checks (`site/guide/boundaries.md`), and **a
  module** is a top-level folder of `src` for `withModularity` (`site/guide/modularity.md`).
- **The shared block:** what `boundariesBlock` (`src/boundaries-block.ts`) returns. All three factories build their
  block with it.
- **`rootDir`:** the option every boundary factory requires, an absolute path. For `withArchitecture` and
  `withModularity` it is meant to be the app's own root folder; for `withWorkspace`, the monorepo's.
- **The app:** the project whose folders `withArchitecture` or `withModularity` checks, whether it is an app or a
  package.
- **A neighbor:** a package of the same monorepo that sits outside the app's own root folder.
- **A workspace link:** the link a package manager makes in `node_modules` to a neighbor's folder, so that the
  neighbor can be imported by its package name.
- **(tried):** the session ran it on 2026-12-26, in a scratch monorepo, with the code of this branch before any
  change and the settings named here added by hand. Nothing of that is kept; the results are in the work
  item's brainstorm record (`yak work brainstorm-show`), which is kept outside this repository.
- **The real path** of a folder: its absolute path with every symlink followed and no `..` in it.

## Intent

Two things are wrong today. Both were reproduced on `main` at e785e16, in a scratch monorepo with an app at
`apps/app` and a neighbor at `packages/core`.

**False errors in a monorepo.** `withArchitecture` and `withModularity` should have nothing to say about a neighbor.
But the plugin compares the end of a file's path with patterns such as `src/shared/**`, so a neighbor's file can be
taken for one of the app's own:

- `withArchitecture`, with a layer named `shared`: importing `packages/core/src/shared/a.ts` was judged as an import
  of the app's own `shared` layer.
- `withModularity`: importing `packages/core/src/lib/deep/a.ts` was reported. Its patterns match any folder name, so
  the same goes for any import two folders deep into a neighbor's `src`.

It happens when the import resolves to the neighbor's source files, through a tsconfig `paths` alias or a workspace
link; both were tried.

**`ignore` is documented wrongly.** The guide pages and the type comments of all three factories say that the option
`ignore` takes "import patterns". It takes patterns for file paths. `ignore: ['@x/core/**']`, the import's name,
changes nothing and says nothing; `ignore: ['**/packages/core/**']`, the file's path, works, and is today's way
around the false errors. One of the owner's apps passes an import name, where it has no effect.

## Goals, non-goals and anti-goals

**Goals:**

- With `rootDir` set to the app's own root folder, the app's imports of a neighbor are never reported by
  `withArchitecture` or `withModularity`, with nothing else for the user to set.
- Every forbidden import from one of the app's folders to another is still reported, however the path of the app's
  root folder is written in `rootDir`. The exceptions this work accepts are under Risks: several apps' blocks without
  `files`, a `rootDir` that names another folder, and a folder of the app that is a symlink to a place outside it.
- Someone who reads the guide or the type comments writes an `ignore` pattern that works.

**Non-goals:**

- Any change to what `withWorkspace` checks (owner). Its `rootDir` is meant to be the monorepo's root, so its
  packages are not outside it. Only its `ignore` wording changes.
- Import names in `ignore`, or a warning about them. A name already written there still does nothing (the session's
  proposal; the owner found nothing wrong with it).
- The same mistake inside `rootDir`: a nested folder such as `apps/app/tools/src/lib/deep/` can still be taken for
  one of the app's modules.
- A config whose `rootDir` is the monorepo's root, for `withArchitecture` or `withModularity`. The neighbors are then
  inside `rootDir`, so everything stays as it is today, the false errors included (tried). The way out is a block per
  app, or `ignore` when the app itself lives at the monorepo's root (DOC-3).
- Imports written in a neighbor's files. When the app's config also lints a neighbor, a neighbor's file that imports
  from the app can still be reported. `files` on the block avoids it (DOC-3 shows how).

**Anti-goals,** failures even if it technically works:

- The false errors go away because the checks went quiet.

## Requirements

### Files outside `rootDir`

- **OUT-1** The blocks of `withArchitecture` and `withModularity` set `boundaries/flag-as-external` to
  `{ outsideRootPath: true }`. The plugin then treats an import that resolves to a file outside
  `boundaries/root-path` as external, and it does not check external imports (`_isOutsideRootPath` in
  `node_modules/@boundaries/elements/dist/index.js`, and `dist/Rules/Dependencies.js` in the plugin).
- **OUT-2** The same two blocks set `boundaries/root-path` to the real path of `rootDir`. The plugin decides what is
  outside by comparing the start of two path strings, and the resolver gives it real paths, so without this a
  `rootDir` that goes through a symlink or has `..` in it puts every file outside and turns every check off without
  a word (tried). The real path comes from `fs.realpathSync`, not from its `.native` form. The resolver follows
  symlinks one folder at a time and keeps the upper and lower case it was given (`canonicalize_with_visited` in the
  [source of `unrs-resolver`](https://github.com/unrs/unrs-resolver/blob/v1.12.2/src/cache/cache_impl.rs)), and
  so does `fs.realpathSync`; `.native` may change the case and so cause the mismatch it should remove.
- **OUT-2a** The same two factories throw when `rootDir` is not a folder on disk (the session's call). The error
  starts with the factory's name, as the ones about `tsconfigPath` do, and names `rootDir` and the path it was
  given. It comes before the check of `tsconfigPath`, which is looked up under `rootDir`.
  Today such a `rootDir` still checks imports, because only the end of a path is compared; with OUT-1 it would check
  nothing and say nothing (tried). Today's tests that pass a made-up `/r` to these two get a real folder.
- **OUT-3** `withWorkspace` checks what it checks today. Its block sets `boundaries/flag-as-external` to
  `{ outsideRootPath: false }`, the plugin's default, and keeps `boundaries/root-path` as given. ESLint merges the
  settings of all blocks that apply to a file key by key: where two blocks set the same key the later one wins, and a
  key only the earlier one sets stays. So without the explicit `false` a `withWorkspace` block placed after
  one of the other two would inherit their `true`, and with a `rootDir` that is not a real path it would go quiet
  (tried).
- **OUT-4** `rootDir` is still used as given for everything else: finding the tsconfig, the resolver, and the text
  of errors.

### Tests

- **TST-1** For each of `withArchitecture` and `withModularity`, a test lints an app that imports a neighbor's file
  whose path ends like one of the app's own forbidden folders, once through a tsconfig `paths` alias and once
  through a workspace link, and gets no `boundaries/` message. Each of these tests fails on today's code.
- **TST-2** For each of the two factories, a forbidden import between the app's own folders is still reported with
  `rootDir` written as the real path, through a symlink, and with `..` in it. For one of them, it is also still
  reported when ESLint itself runs through a symlink to the app (its `cwd`), the case that ruled out two of the
  alternatives.
- **TST-2a** For each of the two, a `rootDir` that is not on disk, and one that is a file, throw the error of OUT-2a.
- **TST-2b** For one of the two, a config with two apps, each block limited by `files` as in DOC-3, reports a
  forbidden import in both apps.
- **TST-3** `withWorkspace` with `..` in its `rootDir`, placed after a `withArchitecture` block for the same files,
  still reports a forbidden import between two packages.
- **TST-4** `__tests__/boundaries-block.test.ts` passes `ignore: ['@scope/**']`, an import name. It passes a file
  path pattern instead.
- **TST-5** For one factory, a test shows that an `ignore` pattern relative to `rootDir` stops a forbidden import
  from being reported, both when it matches the importing file and when it matches the imported one. DOC-1 promises
  this.

### Documentation

- **DOC-1** The `ignore` row in `site/guide/boundaries.md`, `site/guide/modularity.md` and
  `site/guide/workspace.md` says that it takes patterns for file paths, not import names; that a pattern is matched
  against the path relative to `rootDir`; that a matching file is skipped both when it is imported and when it does
  the importing; and that the default is `[]`. It gives an example, such as `src/generated/**`. Text on the page
  below the table, or in it if it fits, adds:
  - A file outside `rootDir` is matched by its whole path, so its pattern starts with `**/`. Such a pattern matches
    nothing when a folder on that path has a name that starts with a dot (tried).
  - For `withWorkspace`, whose example is `packages/legacy/**`: relative patterns work only when `rootDir` is a real
    path (tried). `import.meta.dirname` is one; for a folder above the config, use
    `path.resolve(import.meta.dirname, '..')`, not a string with `..` in it.
- **DOC-2** The comment on `ignore` in these four type files says the same in short:
  `src/types/with-architecture-options.type.ts`, `src/types/with-modularity-options.type.ts`,
  `src/types/with-workspace-options.type.ts` and `src/types/boundaries-block-options.type.ts`.
- **DOC-3** `site/guide/boundaries.md` and `site/guide/modularity.md` say, in a short section on monorepos:
  - Imports of files outside `rootDir` are not checked, so with `rootDir` at the app's own root folder a neighbor
    needs no `ignore`. With `rootDir` at the monorepo's root, a neighbor's files can be taken for the app's.
  - An app whose own root folder is the monorepo's root, with the packages in a folder below it, lists that folder in
    `ignore`, such as `ignore: ['packages/**']`.
  - A config that covers several apps needs one block per app, each with its own `rootDir` and with `files` limiting
    it to that app. Without `files`, only the last block's app is checked. The factories have no `files`
    option, so the section shows how to add it to what they return (tried):

    ```js
    ...withArchitecture({ rootDir: `${import.meta.dirname}/apps/web` }).map((block) => {
      return { ...block, files: ['apps/web/**'] };
    }),
    ```

- **DOC-3a** Where the guide pages for `withArchitecture` and `withModularity`, and the `rootDir` comments in their two
  type files, say what `rootDir` is, they say that it should be the app's own root folder, and that imports
  of files outside it are not checked. Today none of them says the second part. This includes
  the introduction of `site/guide/boundaries.md`.
- **DOC-3b** The "Errors" item in both guide pages, and the `@throws` lines of the two factories, name the error of
  OUT-2a.
- **DOC-4** The doc comment of `boundariesBlock` in `src/boundaries-block.ts`, and the one on `rootDir` in
  `src/types/boundaries-block-options.type.ts`, say what the block now sets for which factory.

### Release

- **REL-1** The change to the code is committed as a breaking fix (`fix!`, with a `BREAKING CHANGE:` note), so it goes
  out as a major release, 10.0.0 (owner). It removes false errors, but some configs that are checked today, by
  accident, lose checks or stop with an error.
- **REL-2** The commit's subject says that `withArchitecture` and `withModularity` now check only imports inside
  `rootDir`. The `BREAKING CHANGE:` note, which `CHANGELOG.md` takes over in full, says what changes for whom, and what
  to do:
  - A config with several apps' blocks and no `files` now checks only the last app: add `files` to each block, as in
    the example of DOC-3.
  - A `rootDir` that names a folder the app is not in now checks nothing: set it to the app's own root folder.
  - A `rootDir` that is not a folder is now an error.

## Alternatives considered

- **Limiting the block to the app's files with ESLint's `basePath`.** It would also cover a neighbor's own files and
  several blocks without `files`. But when a project is linted through a symlinked folder, as an editor may do, the
  block then applies to no file and every check is off without a word (tried). The plugin's own
  `boundaries/include` setting fails the same way (tried).
- **OUT-1 without the real path of OUT-2.** Tried: every check goes off for a symlinked `rootDir`, or one with `..`.
- **`outsideRootPath: true` in all three factories,** with an error when a `withWorkspace` package's `path` points
  outside `rootDir`. This was the first proposal. `withWorkspace` doesn't have the problem, and the change would have
  brought it a new error and a new way to go quiet. The owner agreed to leave it alone.
- **Matching the whole path.** Each pattern the factories hand the plugin has a `mode`; with `full` in place of
  today's `file`, the plugin compares the whole path instead of its end. It would also stop the
  mistake for nested folders inside `rootDir`. But it too turns every check off when a project is linted through a
  symlinked folder (tried).
- **Telling users to put neighbors in `ignore`.** It works today, but every monorepo would have to know about it.
- **Import names in `ignore`.** The plugin can do it: `customSourcePatterns`, also under
  `boundaries/flag-as-external`, matches the import as written (tried). But one option would then take two kinds of
  pattern that look alike, and with the false errors gone, the one use seen for it is gone too.

## Risks

- **A config with several apps' blocks and no `files` loses checks without a word.** Today both apps are checked,
  because the patterns match the end of any path. The last block's `boundaries/root-path` wins for every file. With this
  change the last block's `rootDir` puts the other apps outside (tried: a forbidden import in the first of two apps
  is no longer reported; with `files` on each block both are). DOC-3 and REL-2 tell users.
- **`ignore` and symlinks.** This is about `withArchitecture` and `withModularity`; for `withWorkspace` nothing
  changes. A relative `ignore` pattern matches an importing file only when the file's path starts
  with `boundaries/root-path`. With the real path there, such a pattern stops matching when `rootDir` is a symlink
  and ESLint also runs through that symlink. It starts matching in two cases where it doesn't today: a symlinked
  `rootDir`, or one with `..` in it, when ESLint runs from the real folder. Accepted (the session's call): what is
  lost shows as an extra error, not as a missing one, and `import.meta.dirname` already gives a real path. A
  pattern such as `**/src/generated/**` still matches then, unless a folder on the path has a name that starts with a
  dot (tried).
- **A `rootDir` that names the wrong folder loses checks without a word,** such as the folder of a shared config that
  the app is not in. It is checked today, by accident; with this change every import is outside it (tried). OUT-2a
  catches only a folder that isn't there. An error when `rootDir` has no `src` folder would catch more, but it would
  also stop a config at a monorepo's root, whose apps are inside `rootDir` and are still checked. DOC-3a says what
  `rootDir` has to be.
- **Upper and lower case in paths,** such as `c:` and `C:` on Windows. A `rootDir` spelled in another case than the
  paths of the linted files puts every file outside. With `import.meta.dirname` both normally come from the folder
  ESLint was started in, and OUT-2 leaves the case alone. Accepted (the session's call), and not tried: there was
  only a Linux computer. On Windows, the `install` job in `.github/workflows/ci.yml` fails unless a forbidden import
  is reported, but it tries only one spelling.
- **The environment variable `ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH`** takes the place of `boundaries/root-path` when it
  is set. A wrong value does little harm today; with this change it puts every file outside. Accepted (the session's
  call): it is the plugin's own switch, and nothing here sets it.
- **A folder of the app that is a symlink to a place outside it,** such as `src/shared`. The resolver follows it, so
  imports of its files are outside `rootDir` and not checked. Accepted (the session's call): those files are a
  neighbor's.
- **A later version of the plugin changes `outsideRootPath`.** The version is pinned, and TST-1 and TST-2 fail
  if it does.

## Left to the builder

- How `boundariesBlock` learns which of its callers want OUT-1 and OUT-2.
- The fixtures. A workspace link and a symlinked `rootDir` need symlinks, which may be made when the test runs, in a
  temporary folder, instead of being committed.
- The exact wording and the place of the guide text.
