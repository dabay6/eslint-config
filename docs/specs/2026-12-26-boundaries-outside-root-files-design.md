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
- **The shared block:** what `boundariesBlock` (`src/boundaries-block.ts`) returns. All three factories build their
  block with it.
- **`rootDir`:** the option every boundary factory requires, an absolute path. For `withArchitecture` and
  `withModularity` it is the app's root folder; for `withWorkspace` it is the monorepo's.
- **The app:** the project whose root folder `rootDir` names, whether it is an app or a package.
- **A neighbor:** a package of the same monorepo that sits outside the app's `rootDir`.
- **A workspace link:** the link a package manager makes in `node_modules` to a neighbor's folder, so that the
  neighbor can be imported by its package name.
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

- An app's own imports of a neighbor are never reported by `withArchitecture` or `withModularity`, with nothing for
  the user to set.
- Every forbidden import from one of the app's folders to another is still reported, however `rootDir` is written.
- Someone who reads the guide or the type comments writes an `ignore` pattern that works.

**Non-goals:**

- Any change to what `withWorkspace` checks (owner). Its `rootDir` is meant to be the monorepo's root, so its
  packages are not outside it. Only its `ignore` wording changes.
- Import names in `ignore`, or a warning about them. A name already written there still does nothing (the session's
  proposal; the owner found nothing wrong with it).
- The same mistake inside `rootDir`: a nested folder such as `apps/app/tools/src/lib/deep/` can still be taken for
  one of the app's modules.
- Imports written in a neighbor's files. When the app's config also lints a neighbor, a neighbor's file that imports
  from the app can still be reported. `files` on the block avoids it (DOC-3).

**Anti-goals,** failures even if it technically works:

- The false errors go away because the checks went quiet.

## Requirements

### Files outside `rootDir`

- **OUT-1** The blocks of `withArchitecture` and `withModularity` set `boundaries/flag-as-external` to
  `{ outsideRootPath: true }`. The plugin then treats an import that resolves to a file outside
  `boundaries/root-path` as external, and it does not check external imports.
- **OUT-2** The same two blocks set `boundaries/root-path` to the real path of `rootDir`. When `rootDir` does not
  exist on disk, they set it to `rootDir` as given, as today, and nothing throws. The plugin decides what is outside
  by comparing the start of two path strings, and the resolver gives it real paths, so without this a `rootDir` that
  goes through a symlink or has `..` in it puts every file outside and turns every check off without a word.
- **OUT-3** The block of `withWorkspace` stays as it is: no `boundaries/flag-as-external`, and
  `boundaries/root-path` as given.
- **OUT-4** `rootDir` is still used as given for everything else: finding the tsconfig, the resolver, and the text
  of errors.

### Tests

- **TST-1** For each of `withArchitecture` and `withModularity`, a test lints an app that imports a neighbor's file
  whose path ends like one of the app's own forbidden folders, once through a tsconfig `paths` alias and once
  through a workspace link, and gets no `boundaries/` message. Each of these tests fails on today's code.
- **TST-2** For each of the two factories, a forbidden import between the app's own folders is still reported with
  `rootDir` written as the real path, through a symlink, and with `..` in it.
- **TST-3** A test holds OUT-3.
- **TST-4** `__tests__/boundaries-block.test.ts` passes `ignore: ['@scope/**']`, an import name. It passes a file
  path pattern instead.
- **TST-5** For one factory, a test shows that an `ignore` pattern relative to `rootDir` stops a forbidden import
  from being reported, both when it matches the importing file and when it matches the imported one. DOC-1 promises
  this.

### Documentation

- **DOC-1** The `ignore` row in `site/guide/boundaries.md`, `site/guide/modularity.md` and
  `site/guide/workspace.md` says that it takes patterns for file paths, not import names; that a path inside
  `rootDir` is matched relative to `rootDir`; that a matching file is skipped both when it is imported and when it
  does the importing; and that the default is `[]`. It gives an example inside `rootDir`, such as
  `src/generated/**` (`packages/legacy/**` for `withWorkspace`).
- **DOC-2** The comment on `ignore` in these four type files says the same in short:
  `src/types/with-architecture-options.type.ts`, `src/types/with-modularity-options.type.ts`,
  `src/types/with-workspace-options.type.ts` and `src/types/boundaries-block-options.type.ts`.
- **DOC-3** `site/guide/boundaries.md` and `site/guide/modularity.md` say, in a short section on monorepos:
  - Imports of files outside `rootDir` are not checked, so a neighbor needs no `ignore`.
  - A config that covers several apps needs one block per app, each with its own `rootDir` and with `files` limiting
    it to that app. Without `files`, only the last block's app is checked. It shows an example.
- **DOC-4** Comments in the code that describe what the shared block sets are brought up to date.

### Release

- **REL-1** The change to the code is committed as a `fix`, so it goes out as a patch release (the session's call):
  it removes false errors, and what stops being checked was checked by accident. The commit's body says that a
  config with several apps' blocks and no `files` now checks only the last one, and what to add.

## Alternatives considered

- **Limiting the block to the app's files with ESLint's `basePath`.** It would also cover a neighbor's own files and
  several blocks without `files`. But when a project is linted through a symlinked folder, as an editor may do, the
  block then applies to no file and every check is off without a word (tried). The plugin's own
  `boundaries/include` setting fails the same way (tried).
- **The setting without the real path.** Tried: every check goes off for a symlinked `rootDir`, or one with `..`.
- **The setting in all three factories,** with an error when a `withWorkspace` package's `path` points outside
  `rootDir`. This was the first proposal. `withWorkspace` doesn't have the problem, and the change would have
  brought it a new error and a new way to go quiet. The owner agreed to leave it alone.
- **Matching from the start of the path,** by writing the patterns as absolute paths. The plugin strips `rootDir`
  from the paths of the app's files before it compares them, so such patterns would match none of them.
- **Telling users to put neighbors in `ignore`.** It works today, but every monorepo would have to know about it.
- **Import names in `ignore`.** The plugin has no such option, so this package would have to turn names into paths.
  With the false errors gone, the one use seen for it is gone too.

## Risks

- **A config with several apps' blocks and no `files` loses checks without a word.** Today both apps are checked,
  because the patterns match the end of any path; the settings of the last block win for every file. With this
  change the last block's `rootDir` puts the other apps outside (tried: a forbidden import in the first of two apps
  is no longer reported; with `files` on each block both are). DOC-3 and REL-1 tell users.
- **`ignore` and symlinks.** A relative `ignore` pattern matches an importing file only when the file's path starts
  with `boundaries/root-path`. With the real path there, such a pattern stops matching when `rootDir` is a symlink
  and ESLint also runs through that symlink. It starts matching in two cases where it doesn't today: a symlinked
  `rootDir`, or one with `..` in it, when ESLint runs from the real folder. Accepted (the session's call): what is
  lost shows as an extra error, not as a missing one, `import.meta.dirname` already gives a real path, and
  `**/src/generated/**` works in every case.
- **Upper and lower case in paths,** such as `c:` and `C:` on Windows. A `rootDir` whose case differs from the
  resolver's paths would put every file outside. Not tried: there was only a Linux computer to try it on.
  `import.meta.dirname` gives the case Node loaded the config with.
- **A later version of the plugin changes the setting.** The version is pinned, and TST-1 and TST-2 fail if it does.

## Left to the builder

- How `boundariesBlock` learns which of its callers want OUT-1 and OUT-2.
- Which Node function gives the real path. One that also corrects upper and lower case is better, if it costs
  nothing.
- The fixtures. A workspace link and a symlinked `rootDir` need symlinks, which may be made when the test runs, in a
  temporary folder, instead of being committed.
- The exact wording and the place of the guide text.
