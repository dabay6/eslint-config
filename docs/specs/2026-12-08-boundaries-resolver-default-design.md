# Boundary factories resolve aliased imports by default

**Status:** draft.

**Work item:** `2026-12-08-architecture-resolver-project`, on the branch
`fix/architecture-resolver-project`. Answers GitHub issue #11.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, rather than by the
  owner. The owner checks these when approving the spec.
- **The builder:** whoever implements this spec, a person or an AI session.
- **The plan:** the implementation plan the builder writes after this spec is approved, a file under
  `docs/plans/`.
- **A work item:** one piece of work in the owner's work tracker, which is kept outside this
  repository. Each has an id and, once started, a branch here. This spec names two others:
  `2026-11-10-go-public-npm` (branch `feat/go-public-npm`) and `2026-12-08-own-boundaries-plugin`
  (queued, no branch yet).
- **The idea review and the spec review:** independent readers reviewed the idea before this spec
  was written (three "idea readers") and the spec once it was drafted. Where the spec says a choice
  changed after one of them, that is what it means.
- **The presets:** the factories a config starts with: `withBase` (src/base.ts) and the ones built on
  it, such as `withTypescript` (src/typescript.ts), `withReact` (src/react.ts) and `withVue`
  (src/vue.ts).
- **The boundary factories:** `withArchitecture`, `withModularity` and `withWorkspace`. A config
  spreads one after a preset. Each returns one config block that turns on
  `eslint-plugin-boundaries`, the plugin that checks which folder may import which, through its rule
  `boundaries/dependencies`. The words for what they check ("layer" for `withArchitecture`; "module",
  "public root" and "internals" for `withModularity`) are defined in `site/guide/boundaries.md` and
  `site/guide/modularity.md`.
- **The boundaries block:** that config block. All three factories build it with the internal
  function `boundariesBlock` (src/boundaries-block.ts), and each gives it a `name`:
  `dabay6/architecture`, `dabay6/modularity` or `dabay6/workspace`.
- **`rootDir`:** the option every boundary factory requires: the absolute path of the project's root
  folder, usually `import.meta.dirname` in the project's ESLint config.
- **An aliased import:** an import written through an alias in place of a relative path such as
  `../store/app.store.ts`. The package knows two kinds (`site/guide/import-paths.md`): a tsconfig or
  jsconfig `paths` alias, such as `@/store/app.store.ts`, and a package.json `imports` alias, such as
  `#store/app.store.ts`.
- **A resolver:** code that turns an import's text into the file it points at. The plugin can only
  check an import once it knows that file.
- **The TypeScript resolver:** the package `eslint-import-resolver-typescript`, already a dependency
  of this package. The `typescript` key in an
  `import/resolver` setting selects it, and its `project` option names the tsconfig whose `paths`
  aliases it follows. It follows package.json `imports` aliases too, from the package.json nearest
  the importing file, whatever `project` names. `alwaysTryTypes` is another of its options, which
  `withWorkspace` sets to `true` today; this work keeps it as it is.

## Intent

`eslint-plugin-boundaries` 6.0.2 finds its resolver in one place: the ESLint setting
`import/resolver`. Without that setting it falls back to a plain Node resolver that knows no aliases
and tries only the extensions `.mjs`, `.js`, `.json` and `.node`
(`node_modules/eslint-import-resolver-node/index.js`). So it resolves a relative import of a
TypeScript file only when the extension is written (`../store/app.store.ts`), and no aliased import
at all. It treats an import it cannot resolve as outside the project, so it reports nothing for it.

What exists today:

- `boundariesBlock` writes `import/resolver` only when its caller passes `resolverProject`
  (src/boundaries-block.ts, the `settings` object).
- `withWorkspace` passes it: `<rootDir>/tsconfig.json`, or its `tsconfigPath` option
  (src/workspace.ts, the `resolverProject` constant).
- `withArchitecture` (src/architecture.ts) and `withModularity` (src/modularity.ts) don't pass it and
  have no option for it.
- `withTypescript` writes a resolver under `import-x/resolver` (src/typescript.ts, the
  `dabay6/typescript` block's `settings`). That is a different setting, for a different plugin, and
  the boundaries plugin never reads it.

So a project that uses `withArchitecture` or `withModularity` gets no check on aliased imports, or on
relative imports written without an extension, unless it writes an `import/resolver` block by hand.
This is worse than it sounds. The
`dabay6/no-relative-parent-import` rule, on in `withTypescript`, requires an alias for any import that
climbs a folder, and almost every import from one layer or module to another climbs. In such a project
nearly every import the factories exist to check goes unchecked, and lint passes. The existing
behavior tests pass only because their fixtures use relative imports with the extension written.

What a spike showed. Before this spec was approved, a throwaway script linted small scratch fixtures
with today's `withArchitecture` and `withModularity`, first as they are and then with a hand-written
`import/resolver` block after them that names the fixture's config file, which is the setting RES-2
writes. In place of the presets it used config blocks that set only the parser for `.ts` and `.vue`
files, and nothing from it is kept. A "forbidden import" below is one the factory's rules forbid.

| Row | Forbidden import | Today | With the setting |
|---|---|---|---|
| 1 | Relative, to a `.ts` file, extension written | reported | reported |
| 2 | Relative, to a `.ts` file, extension left off | not reported | reported |
| 3 | `@/` alias, to a `.ts` file, extension written or left off | not reported | reported |
| 4 | `#` alias from package.json `imports` (a plain string target), extension written | not reported | reported |
| 5 | `@/` alias written inside a `.vue` file, to a `.ts` file | not reported | reported |
| 6 | Relative, to a `.vue` file, extension written | reported | reported |
| 7 | `@/` alias, to a `.vue` file, extension written | not reported | reported |
| 8 | Relative or `@/` alias, to a `.vue` file, extension left off | not reported | not reported |
| 9 | `@/` alias in a JavaScript file, aliases in `jsconfig.json`, setting names that file | not reported | reported |
| 10 | Rows 2 and 3, the tsconfig gets its `paths` through `extends` from a file in another folder | not reported | reported |
| 11 | Rows 2 and 3, the root `tsconfig.json` holds only `references` and a referenced file declares `paths` | not reported | reported |
| 12 | Rows 1 to 3, the setting names no tsconfig, or one that is not on disk | as rows 1 to 3 | rows 1 and 2 reported, row 3 not |
| 13 | Rows 1 to 3, the setting names a tsconfig cut off mid-file | as rows 1 to 3 | none reported, row 1 included |
| 14 | Rows 1 to 3, the setting names a tsconfig whose `extends` file is missing | as rows 1 to 3 | every file reports `Resolve error: Tsconfig not found` |

A tsconfig with comments and trailing commas, and a setting that names the folder holding the
tsconfig, both resolved like row 3. So did a root folder with glob characters in its name: the
resolver was called directly for an aliased import, with a tsconfig under folders named with `[ ]`,
`( )`, `{ }`, `!`, `+`, `@` and a space, from the folder above, from an unrelated folder and from
inside, and it resolved every time, while the same call with a missing tsconfig or none did not. A
real pattern that matches two tsconfigs (`arch?x?/tsconfig.json`) resolved as well, with a warning
from the resolver about multiple projects. What the rows mean for this work:

- Rows 2 to 7 and 9 to 11 are the fix: everything the factories should check is checked, in the
  common tsconfig layouts, Vite's `references` layout included.
- Row 12: without a tsconfig the TypeScript resolver still resolves everything except `paths`
  aliases, which is more than the plugin resolves today. So a project with no tsconfig loses nothing.
  But a mistyped path quietly loses the aliases, and RES-5 makes that an error.
- Row 13 is a quiet failure worse than today, because it stops the check on relative imports that
  works now. RES-5a makes it an error.
- Row 14 shows that when the TypeScript resolver fails loudly, the message comes out under the
  `boundaries/dependencies` rule. A test that only counts that rule's errors would pass on it
  (TST-10).
- Row 8 is the one case this work leaves unresolved: it is reported only when the resolver object
  also lists `.vue` among its `extensions`.

Why now: the package is published today, at version 9.5.0, to GitHub Packages, where only the owner's
own projects can install it. Work item `2026-11-10-go-public-npm` is about to move it to the public
npm registry. Fixing this bug turns a passing lint red in any project with a hidden violation. While
the only users are the owner's own projects, that can ship as a plain fix. After the launch it would
be a breaking change for strangers.

## Goals, non-goals and anti-goals

**Goals:**

- With `withArchitecture` or `withModularity` in a config, a forbidden import fails lint whether it
  is written as an alias or a relative path, and with its extension or without, with no resolver
  settings written by the user. The one exception is the `.vue` case under Non-goals.
- One rule decides which tsconfig the boundaries plugin resolves with, written once and shared by all
  three boundary factories.
- A `tsconfigPath` that names no file, and a tsconfig the TypeScript resolver cannot load, are errors
  the user sees, not a lint that passes.
- It ships as a fix, before the package has outside users.

**Non-goals:**

- Replacing `eslint-plugin-boundaries` with a plugin of the project's own. That is queued as work
  item `2026-12-08-own-boundaries-plugin` (the owner's call).
- Any change to `eslint-plugin-boundaries` itself.
- `withTypescript` or `withVue` writing `import/resolver`. The owner dropped this after the idea
  review (see Alternatives considered).
- An import of a `.vue` file written without its extension, relative (`./card` for `card.vue`) or
  aliased (`@/components/card`). It is not resolved today and stays unresolved, because the resolver
  object the boundaries block writes lists no `.vue` extension. Every other import that involves a
  `.vue` file is in scope and resolves (spike rows 5 to 7; TST-9). This is a known limit and the
  session's call: Vue's own tooling expects the extension to be written, so the case is rare, and
  listing `.vue` would add an `extensions` key to what `withWorkspace` emits. DOC-1 documents it.
- A way to turn the resolver off. None is needed: with no tsconfig the TypeScript resolver still
  resolves more than the plugin does today (spike row 12).
- A note under `docs/migrations/`. The package has no outside users to migrate (the session's call).

**Anti-goals,** failures even if it technically works:

- A lint that still passes on a forbidden import because the resolver quietly resolved nothing. That
  is the bug this work removes, so no known path through the change may bring it back. RES-5 and
  RES-5a close the paths found; the Risks section names the one that stays open.
- The tsconfig path rule copied into each factory, where the copies can drift apart.
- A change to what `withWorkspace` reports for a project whose config builds and lints correctly
  today.
- A release labelled as a fix that goes out after strangers can install the package.

## Requirements

### The resolver rule

- **RES-1** `boundariesBlock` takes an optional `tsconfigPath` in place of `resolverProject`, and works
  out the resolver's tsconfig itself: with a relative `tsconfigPath`, that path under `rootDir`; with
  an absolute one, that path unchanged; with none, the default in RES-1a. This is the rule
  `withWorkspace` applies today, moved (the owner's call).
- **RES-1a** The default is the first of `<rootDir>/tsconfig.json` and `<rootDir>/jsconfig.json` that
  exists. When `tsconfig.json` exists, that is what `withWorkspace` uses today. The `jsconfig.json`
  step is new, and the session's call: it is the order the package already uses to find a project's
  aliases (`CONFIG_FILES` in src/alias-map.ts, which decides whether `withBase` turns on
  `dabay6/no-relative-parent-import`), and the order the TypeScript resolver uses itself. The two
  file names and their order are written once, and both alias discovery (src/alias-map.ts) and
  `boundariesBlock` read them from there. When neither file exists, there is no tsconfig, and that
  is not an error (RES-2).
- **RES-2** `boundariesBlock` always writes `settings['import/resolver']`. With a tsconfig from
  RES-1 it is `{ typescript: { alwaysTryTypes: true, project: <that path> } }`, the object
  `withWorkspace`'s block carries today. With none it is `{ typescript: { alwaysTryTypes: true } }`,
  with no `project` key. The block keeps having no `files` key, so the setting applies to every file
  the block lints, JavaScript files included.
- **RES-3** `withArchitecture` and `withModularity` each take an optional `tsconfigPath` option and
  pass it to `boundariesBlock`. It has the same name and meaning as `withWorkspace`'s (the owner's
  call).
- **RES-4** `withWorkspace` passes its `tsconfigPath` to `boundariesBlock` and no longer works the path
  out itself. For the same options and a tsconfig that exists and loads, the config it returns is
  the same as today's.
- **RES-5** When a `tsconfigPath` was given and is not a file on disk, `boundariesBlock` throws while
  the config is being built. `tsconfigPath` names one file: a folder does not count, and a glob
  pattern is not expanded, so a pattern throws unless a file has that exact name. The error starts with the factory's
  name, as the package's existing errors do (`withArchitecture: ...`), and names the path it looked
  at and the `tsconfigPath` option. The reason: `eslint-import-resolver-typescript` 4.4.5 drops a
  `project` path that is not on disk, with no message (its `lib/normalize-options.js`), so a mistyped
  path would quietly lose the project's `paths` aliases (spike row 12).
- **RES-5a** When there is a tsconfig, from `tsconfigPath` or from the default, `boundariesBlock`
  checks while the config is being built that the TypeScript resolver can load it, by asking the
  resolver itself: it calls the resolver's `resolve` function, the one the boundaries plugin calls,
  with the options RES-2 is about to write, for the tsconfig file by its own name from its own
  folder. When the resolver throws or reports the file as not found, `boundariesBlock` throws an
  error like RES-5's, with the resolver's message when it gave one. In the spike this probe found the
  file for a good tsconfig, one with comments and trailing commas, and a `jsconfig.json`; reported it
  not found for a tsconfig cut off mid-file; and threw for one whose `extends` file is missing. This
  is the session's call.
- **RES-5b** A missing tsconfig is an error only when the user named it. With no `tsconfigPath` and
  neither default file, the block is built without a `project` (RES-2) and nothing throws. The
  session proposed this in place of an earlier draft that threw here, and the owner chose it over
  making the case an error. The reasons: the TypeScript resolver without a tsconfig still resolves everything except `paths` aliases (spike row 12); a
  project with no tsconfig or jsconfig at its root usually has no such aliases to lose; a monorepo
  that resolves its packages through workspace links and keeps no tsconfig at its root works with
  `withWorkspace` today and must keep working; and the package's alias discovery already treats a
  missing config file as normal and a broken one as a problem (`__tests__/alias-map.test.ts`).
- **RES-5c** `withWorkspace` changes in these ways and no others. With no `tsconfigPath`: when only a
  `jsconfig.json` is at `rootDir`, its block names that file; when neither default file is there, its
  block has no `project`. Today it names a `tsconfig.json` that is not on disk in both cases, which
  the TypeScript resolver drops, so what it resolves does not change. With a `tsconfigPath` that is
  not a file on disk (RES-5), or a tsconfig the resolver cannot load (RES-5a), it throws, where today
  it returns a config that quietly resolves without that tsconfig. RES-5 also narrows two things that
  work today, because the TypeScript resolver accepts them and `withWorkspace` passes the value on
  unchecked: a `tsconfigPath` that names a folder holding a `tsconfig.json`, and one written as a
  glob pattern that matches one or more tsconfigs. Neither is documented: the option's comment and
  the guide call it the path to the tsconfig. Such a config has to name one file. The session
  proposed this and the owner kept it, believing that none of their configs passes a folder or a
  pattern: one file is what the check and the probe can vouch for, and a pattern that matches
  nothing would otherwise be the quiet failure again.
- **RES-6** No other factory starts writing `import/resolver`. `withTypescript` and `withVue` do not
  change.
- **RES-7** `boundariesBlock` and its options type stay internal: `src/index.ts` exports neither
  today, so renaming `resolverProject` changes no public API. The public change is the new option in
  RES-3.

### Tests

- **TST-1** A fixture for `withArchitecture` whose `tsconfig.json` maps `@/*` to its `src` folder
  holds at least one allowed import between layers and one forbidden one, both written with the
  alias. Linted with `withTypescript` and `withArchitecture({ rootDir })` and nothing else, the
  forbidden file reports at least one `boundaries/dependencies` error and the allowed file reports
  none.
- **TST-1a** The TST-1 fixture also holds two forbidden imports of a `.ts` file written without its
  extension, one relative and one aliased, and each reports a `boundaries/dependencies` error.
- **TST-1b** Two more tsconfig layouts report a forbidden aliased import: one where the root
  `tsconfig.json` gets its `paths` through `extends` from a file in another folder, and one where
  the root `tsconfig.json` holds only `references` and a referenced file declares `paths` (the layout
  Vite generates). If `withTypescript` cannot lint the second layout as it stands, that test may use
  a config block that sets only the parser in its place, as the spike did.
- **TST-2** The same as TST-1 for `withModularity`: a module imports another module's internals
  through the alias (forbidden) and another module's public root through the alias (allowed), linted
  with `withTypescript` and `withModularity({ rootDir })` and nothing else.
- **TST-2a** The TST-2 fixture also holds a forbidden import written with a package.json `imports`
  alias (`#...`), extension written, and it reports a `boundaries/dependencies` error too, so the
  goal holds for both kinds of alias. The fixture has a package.json of its own that declares the
  alias with a plain string target.
- **TST-3** The forbidden-import assertions of TST-1, TST-1a, TST-1b, TST-2, TST-2a and TST-4, and the
  two aliased ones of TST-9, are run once against the code before the change, and fail there because
  no boundaries error is reported, not because of a crash or a parse error. The builder writes these
  tests and runs them before changing any file under `src/`, and records the command and the output
  it saw fail, in the pull request description at the least. That observed run is the proof that
  resolving the import is what makes the tests pass.
- **TST-4** A factory works without `withTypescript`, in a JavaScript project: a fixture with no
  `tsconfig.json`, whose alias is in a `jsconfig.json`, holds a JavaScript file with a forbidden
  aliased import. The factory's output is the whole config, with no preset before it and no
  `tsconfigPath`, and the file reports a `boundaries/dependencies` error. Either `withArchitecture`
  or `withModularity` is enough.
- **TST-5** The rule is tested once, against `boundariesBlock`. The returned block's resolver setting
  is checked for `tsconfigPath` relative and absolute, and left out with a `tsconfig.json`, with only
  a `jsconfig.json`, with both, and with neither, where it has no `project` (RES-1, RES-1a, RES-2).
  Every throw is checked, each message containing the path: a named file that is missing, a named
  folder and a named glob pattern (RES-5), a tsconfig cut off mid-file and one whose `extends` file is missing (RES-5a). A
  tsconfig with comments and trailing commas does not throw. The existing `alias-broken` and
  `ts-jsonc` fixtures hold a tsconfig of each of those two kinds.
- **TST-6** Each of the three factories has a test that its `tsconfigPath` reaches the block (the
  returned block's `project` is the file named) and a test that the RES-5 error starts with that
  factory's name. `withWorkspace`'s existing tests of the three path cases stay, changed only as
  TST-8 says.
- **TST-7** The existing behavior tests that go through the changed code keep their assertions
  unchanged: `architecture-behavior.test.ts`, the behavior part of `modularity.test.ts`,
  `workspace-behavior.test.ts` and `workspace-mechanism.test.ts`. They prove that relative imports
  are still checked as before. One setup changes: `workspace-mechanism.test.ts` appends a
  hand-written `import/resolver` block after `boundariesBlock`. That block is removed and the
  assertions kept, so the test exercises the resolver `boundariesBlock` now writes.
  (`boundaries-characterization.test.ts` builds its block by hand, so the change does not reach it.)
- **TST-8** The two tests in `workspace.test.ts` that name a tsconfig that is not on disk (the
  relative and the absolute case) point at real files, and the path each expects changes with that.
  What they check, how a path is worked out, stays. Tests that pass a made-up root folder (`/r`,
  `/abs/root`) and no `tsconfigPath` need no change for RES-5: such a root has neither default file,
  so nothing throws.
- **TST-9** Vue files are covered. A fixture linted with `withVue` and `withArchitecture` or
  `withModularity` holds three forbidden imports, and each reports a `boundaries/dependencies` error:
  a relative import of a `.vue` file, an aliased import of a `.vue` file, both with the extension
  written, and an aliased import of a `.ts` file written inside a `.vue` file. The first is reported
  today, so it is the check that the change loses nothing. A fourth case pins the workaround DOC-1
  gives: an aliased import of a `.vue` file with the extension left off reports nothing with the
  factory alone, and reports the error once a block after the factory sets the `extensions` list.
- **TST-10** No new test can pass on a resolver failure. Each forbidden import in TST-1 to TST-9
  sits in a file of its own, and its test checks that the message is the rule's dependency
  violation, not one that starts with `Resolve error`.

### Docs

- **DOC-1** `site/guide/boundaries.md` and `site/guide/modularity.md` document `tsconfigPath`: what it
  is for, how a relative and an absolute path are read, and the default, a `jsconfig.json` included.
  Each page also says:
  - that imports the plugin could not resolve before, aliased ones and relative ones written without
    an extension, are checked with no resolver settings of the user's own;
  - that a `tsconfigPath` that names no file, and a tsconfig that cannot be loaded, are errors;
  - that with neither default file at `rootDir` the plugin resolves without a tsconfig, which covers
    everything except `paths` aliases, so a project whose aliases live in another file names it with
    `tsconfigPath`;
  - that this option, and not `withTypescript`'s `tsconfigRootDir`, decides which file the boundaries
    plugin resolves with;
  - the `.vue` limit and its workaround: an import of a `.vue` file is checked only when its
    extension is written, unless the project adds a block after the factory that sets the resolver's
    `extensions` to the list in the Risks section;
  - the one error a user may meet from the install itself,
    `Resolve error: unable to load resolver "typescript"`, with its fix: install
    `eslint-import-resolver-typescript` in the project, at major version 4, the one this package
    uses.
- **DOC-2** `site/guide/workspace.md` is corrected where RES-5c changes what it says: the
  `tsconfigPath` row of its options table and its resolver note both give the default as
  `<rootDir>/tsconfig.json`, and now give the RES-1a default, say that a `tsconfigPath` has to name
  one file, not a folder or a pattern, and say that a missing named file, or a tsconfig that cannot be loaded, is an error. Nothing else on
  that page changes.
- **DOC-3** The new option has a doc comment on `WithArchitectureOptions` and `WithModularityOptions`
  that says what it does for that factory: it names the tsconfig whose aliases the boundaries plugin
  follows, how a relative and an absolute path are read, and the default. The comment on
  `WithWorkspaceOptions` gets the new default. The comments in `boundariesBlock` and its options
  type describe the new behavior.

### Release

- **REL-1** The commits that change `src/` are `fix:` commits, and no commit on the branch is a
  `feat:` or carries a breaking-change marker (the owner's call). The merge keeps that: a merge
  commit, or a squash whose title is a `fix:`. Releases here are made by release-please
  (`.github/workflows/release.yml`): after a merge to `main` it opens a release pull request, and
  merging that one publishes. From `fix:` commits alone it makes a patch release. It counts every
  commit on `main` since the last release, so the release is a patch only if nothing else unreleased
  there is a `feat:`; this work adds nothing that would make it more than a patch.
- **REL-2** The pull request's description names the new `tsconfigPath` option on `withArchitecture`
  and `withModularity`, because a patch release's changelog lists no new options. It says that lint
  may now report `boundaries/dependencies` errors on imports it could not resolve before (aliased
  imports, and relative imports written without an extension), and that these are real violations.
  It says that a config may now throw: when `tsconfigPath` names no file, names a folder or is a
  glob pattern, or when the tsconfig cannot be loaded. And it says what to do with a hand-written `import/resolver` block: if it named a tsconfig
  other than the default, pass that path as `tsconfigPath`; then delete from it the `project` and
  `alwaysTryTypes` keys the factory now sets, and the block itself if nothing is left. It closes
  issue #11.
- **REL-3** Two merges happen before the branch `feat/go-public-npm` merges: this work's pull
  request, and the release pull request release-please opens for it (the owner's call).
- **REL-4** Every job in `.github/workflows/ci.yml` passes on the branch. Besides the build, type
  checks, lint and tests, that includes the docs site build and the commit message check.

## Alternatives considered

- **`withTypescript` also writes its resolver under `import/resolver`,** so one tsconfig setting feeds
  both plugins. Rejected after the idea review. Its settings sit in a block limited to TypeScript
  files, so JavaScript and `.vue` files would still get no resolver. And a project with no
  `withTypescript` in its config would get nothing.
- **Both: the mirror in `withTypescript` and a default in the factories.** This was the owner's first
  choice, replaced after all three idea readers made the same point: the factory's block comes later in
  the config and wins, so the mirrored value never reaches the boundaries plugin. It would add a
  second writer of the same setting that does nothing.
- **A `tsconfigPath` rule written into `withArchitecture` and `withModularity` separately,** as
  `withWorkspace` has it today. Rejected: the same three-way rule in three files, where one copy can
  change without the others.
- **An option named `resolverProject` on `withArchitecture`,** as issue #11 proposed. Rejected:
  `withWorkspace` already calls the same thing `tsconfigPath`, and one name is easier to learn.
- **A default that looks for `tsconfig.json` only.** This was the first draft. Rejected after the spec
  review: the package's alias discovery already accepts `jsconfig.json`, so a JavaScript project would
  be told to use aliases by one part of the package and get an error from another.
- **An error when neither default file exists.** This was a later draft. Rejected after the spec
  review and the spike: it would stop two setups that work today, a JavaScript project with only
  relative imports and a monorepo that resolves through workspace links with no tsconfig at its
  root, and the spike showed the resolver without a tsconfig is not a quiet failure (row 12).
- **That error, with `tsconfigPath: false` to opt out of it.** Rejected with it: once a missing
  default is not an error, there is nothing to opt out of, and the option would add a second meaning
  to a path option.
- **Checking the tsconfig by parsing it,** with `jsonc-parser`, in place of RES-5a's probe. Rejected:
  it checks a stand-in. The resolver reads the file with its own parser, so the two could disagree,
  and where they did the quiet failure of spike row 13 would be back. The probe asks the resolver
  itself and costs one call per config build.
- **Writing `import/resolver` only when a tsconfig exists.** Rejected: without the setting the plugin
  falls back to the Node resolver, which also misses relative imports written without an extension.
- **Fixing the plugin upstream, or writing a plugin of the project's own.** Either is far larger than
  this bug. The second is queued as its own item.

## Risks

- **The owner's own projects turn red on upgrade.** A project that never wrote the resolver block has
  unchecked imports today, the aliased ones and the relative ones without an extension, and some
  will be real violations. That is the fix working. REL-2 says so where the owner will read it, and
  REL-3 makes sure no stranger meets it.
- **A project's aliases live in a tsconfig the default does not find,** such as a
  `tsconfig.paths.json`, with no `tsconfig.json` or `jsconfig.json` at `rootDir`. Its `paths` aliases
  stay unresolved and lint passes, with no message (RES-5b). This is the one quiet path left open on
  purpose. It is narrow: every TypeScript preset already needs a `tsconfig.json` at its
  `tsconfigRootDir` (src/typescript.ts reads it), which is normally the same folder, and the two
  common layouts where that file does not declare `paths` itself, `extends` and `references`, both
  resolve (spike rows 10 and 11). DOC-1 tells such a project to name the file.
- **With no `project`, the TypeScript resolver looks for a tsconfig in the working directory,** not
  in `rootDir` (its `lib/normalize-options.js`). When ESLint runs from another folder that has a
  tsconfig, that file's `paths` apply. This is what `withWorkspace` does today when its default file
  is missing, and RES-5b keeps it.
- **A project already has a hand-written `import/resolver` block.** ESLint merges the `settings` of
  every block that applies to a file, key by key at every depth, and where two blocks set the same
  key the later one wins (`deepMerge` in ESLint's `lib/config/flat-config-schema.js`). So a
  hand-written block after the factory keeps deciding `project`, as today, and any other key it
  sets, such as an `extensions` list or a second resolver, still applies wherever the block sits. A
  block before the factory loses its `project` to the factory's when the factory has one, which
  matters only when the two name different tsconfigs. REL-2 gives the fix: move the path to
  `tsconfigPath` and drop the keys the factory now sets. A block that sets other keys stays, and
  stays supported. No test pins the `project` case, because no setup needs a hand-written `project`
  any more.
- **The probe cannot tell that a tsconfig was dropped.** RES-5a's probe fails when the tsconfig makes
  the TypeScript resolver unusable. If the resolver instead dropped the `project` it was given, the
  probe would still find its file, because a relative lookup works without a tsconfig. The only way
  found to make the resolver drop a `project` is a path that is not on disk, which RES-5 catches
  first; folder names with glob characters were tried and do not do it (Intent).
- **`withTypescript`'s `tsconfigRootDir` and the factory's `rootDir` can name different folders,** so
  the two plugins can resolve with different tsconfigs. This is already true of `withWorkspace`.
  DOC-1 says which option decides for boundaries.
- **The existing relative-import tests could change behavior** once the TypeScript resolver handles
  every import in those fixtures. TST-7 holds them fixed.
- **Two plugins each set up the TypeScript resolver.** `eslint-plugin-import-x` reads
  `import-x/resolver` and the boundaries plugin reads `import/resolver`, so with `withTypescript` in
  the config the same tsconfig may be loaded once for each. The cost has not been measured. It is
  accepted because `withWorkspace` has worked this way since it shipped.
- **The probe and the plugin could use different copies of the TypeScript resolver.** RES-5a's probe
  calls the copy this package depends on, 4.4.5. The boundaries plugin loads the resolver by name,
  looking first from the file being linted and then from its own helper package
  (`node_modules/eslint-module-utils/resolve.js`), never from this package. With a flat install such
  as npm's, where this package's dependencies sit at the top of `node_modules`, both find the same
  copy; that is the only layout checked, and the one `withWorkspace` has relied on. Two things can
  differ elsewhere. Where the plugin finds no copy, lint fails loudly on every file with
  `Resolve error: unable to load resolver "typescript"`. Where the project has its own copy at
  another major version, the plugin uses that one, and what it accepts may differ from what the probe
  saw. DOC-1 covers both.
- **A package.json `imports` alias is tested in one form only:** a plain string target, with the
  extension written in the import. The package's alias discovery and the TypeScript resolver try
  conditions in different orders (src/alias-map.ts; the resolver's `lib/constants.js`), so for a
  target written as a conditions object they could pick different files. And src/typescript.ts
  records a case where the resolver does not resolve a `#` import at all, for workspace packages
  under TypeScript 6. The spike's alias pointed inside the same package.
- **Imports of `.vue` files without the extension stay unchecked** (a non-goal). A project that
  writes imports that way can add an `extensions` list in a block of its own after the factory (see
  the hand-written block risk above). A list given there replaces the TypeScript resolver's
  defaults, so it has to be the full list with `.vue` added. The spike used the one `withVue` already
  sets for the other plugin (src/vue.ts):
  `['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue']`, and it resolved the aliased form.
  DOC-1 gives that list and TST-9 pins it.
- **The spike used parser-only config blocks, not the presets.** The tests run the same cases with
  the real presets in the config. No preset writes `import/resolver` (RES-6), so the results should
  hold. If one of those tests fails for a reason the builder cannot fix inside this spec, the builder
  stops and raises it with the owner, and does not weaken or drop the test.

## Left to the builder

- The fixtures for every test requirement: new folders, or the existing `arch-app`, `mod-pkg`,
  `alias-js` and `vue-app` fixtures under `__tests__/fixtures/` extended, as long as TST-7 holds.
- Where the two default file names live so that alias discovery and `boundariesBlock` share them
  (RES-1a): today they are the unexported `CONFIG_FILES` constant in src/alias-map.ts.
- The wording of the RES-5 and RES-5a errors, within what those requirements say they name, and how
  `boundariesBlock` learns the factory's name for them.
- How `boundariesBlock` imports the resolver's `resolve` function for the probe.
- The layout of the new text on the guide pages: an options table, a note, or both.

## Amendments

### 2026-12-09: The block names its tsconfig under a key the resolver does not read as a pattern

The spec above this section is approved. Its status line still says draft because it was written
before the approval, and approved text is not rewritten. The plan was written from it and carried
out. This entry adds to both: once the owner approves it, its requirements are built on the same
branch, for the same pull request, as changes to the files the plan wrote. The workflow tool this
repository uses lists each changed file on the work item as an amendment of the plan, and the
builder gives each one its reason there, which the owner reads beside the diff when checking the
work.

**RES-9's characters,** or "the characters", are the six RES-9 lists: the five `*`, `?`, `(`, `[`
and `{` on every system, and the backslash on Linux and macOS only.

**The working directory** in this entry is the one of the process that runs ESLint, the folder
Node's `process.cwd()` returns. That is what the TypeScript resolver reads when the boundaries
plugin calls it. ESLint's own `cwd` option does not change it.

Once the plan was built, its code was reviewed: a fresh reader read the change, and a second
session, the fixer, settled what the reader found. The reader found a case the Risks section says
does not exist, and the fixer reproduced it by running it. The TypeScript resolver reads a `project`
path as a glob pattern when the path has `(`, `*` or `?` in it, a closed `[ ]`, or braces that hold
a `,` or `..`. When the working directory is the folder whose name has those characters, or a
folder below it, the pattern matches nothing. The resolver then drops the tsconfig with no message
and follows the `tsconfig.json` or `jsconfig.json` of the working directory, or none. RES-5 does not
catch this, because the file is on disk, and RES-5a's probe does not either, because a relative
lookup works without a tsconfig. The project's `paths` aliases are lost and lint passes, which is
the quiet failure the anti-goals rule out.

The spike's round with such folder names did not show it. From outside the folder the path matches
itself, and from inside the spike used the folder's own `tsconfig.json`, which is also where the
resolver's fallback lands. In the reproduction, a folder named `app (v2)` held a `tsconfig.app.json`
that maps `@/*`. With that file as `project`, the resolver found an aliased import from the folder
above and from an unrelated folder, and did not find it from `app (v2)` or below, while RES-5a's
probe found its file every time.

The review of this entry found a second way the resolver loses a `project` that is on disk, also
run since. Before it looks for the file, the resolver turns every backslash in a `project` path into
a slash. On Linux and macOS a backslash can be part of a folder's name, and the path then names
another place. With a tsconfig under a folder named `back\slash`, the resolver did not find an
aliased import from any working directory but that folder itself.

The resolver reads only the `project` key as a pattern, and rewrites only that key. It also takes
the tsconfig under another key, `tsconfig.configFile`, which it uses as it is given, and a single
`project` ends as that key inside the resolver anyway. The key is in the resolver's options type,
which it takes from `unrs-resolver`, the library it is built on; the resolver's README names only
`project`. So the block writes that key for a tsconfig whose path the resolver could misread, and
`project`, as the approved spec says, for every other (RES-9). This is the owner's choice, made
after two other designs were drafted in this entry and run:

- **An error.** The fixer first made the case an error (commit 92b6885): the block asked the
  resolver which tsconfig it would follow and threw when that was not its own. It lost on who it
  stops: any project under such a folder that names a tsconfig other than the default, or that runs
  ESLint from a folder below `rootDir`, with renaming a folder as the main way out. For a project
  that also uses a TypeScript preset and runs ESLint from below `rootDir`, lint already fails today
  (see "What this entry does not reach"), so the error would have stopped less there than it
  seems; the first group is enough to decide. The IDs RES-8, TST-11, DOC-4 and REL-5 named it in
  the first draft and are not used.
- **The other key for every tsconfig,** with a rule in the block to report a hand-written `project`
  at lint time. It lost because every config written before this fix that sets `project` by hand in
  another block, the setup the issue behind this work was filed from, would have had to delete that
  key, in whatever folder it lives; the rule and the plugin to carry it were there only to say so.
  The IDs RES-11 and TST-14 named that rule in the second draft and are not used.

What was run for the design chosen:

- With `{ alwaysTryTypes: true, tsconfig: { configFile: <path> } }`, the resolver found the aliased
  import in the reproduction from all four working directories, the two inside `app (v2)` included.
- Through ESLint, with `withArchitecture`'s block rewritten to that shape, the forbidden aliased
  import was reported with ESLint run from `app (v2)` and from a folder below it. With `project` and
  no check, nothing was reported from either.
- RES-5a's probe gave the same answer under either key for six tsconfigs: a good one, one with
  comments and trailing commas, a `jsconfig.json`, one that holds only `references`, one cut off
  mid-file, and one whose `extends` file is missing.
- Aliases that come through `extends`, through `references`, from a `jsconfig.json`, and from
  package.json `imports` resolved the same under either key.
- The glob library the resolver uses (`tinyglobby` 0.2.17) was asked about folder names one
  character at a time. It reads a path as a pattern for `(`, `*` and `?` alone, and for `[ ]` and
  `{ }` in the closed forms above. No other character on a keyboard did it, a space included.
- With the tsconfig under the folder named `back\slash`, the resolver found the aliased import
  under `tsconfig.configFile` from every working directory tried.
- Folders named with `?`, `(`, `[ ]` and `{ , }` were each run under both keys from four working
  directories: inside the folder, below it, above it and an unrelated one. With `project` the
  aliased import was lost from inside and below; with `tsconfig.configFile` it was found from all
  four. Folders named with an unclosed `[` or `{` resolved under both keys from all four.
- A folder with `*` in its name is the exception, and stays a limit. Under `tsconfig.configFile`
  relative imports resolve there and aliased ones do not, from any working directory, because a
  `paths` mapping itself uses the asterisk. Under `project` the path is a pattern that can also
  match the tsconfigs of neighboring folders. So aliased imports in a project under such a folder
  stay unchecked, with no message. No such folder can exist on Windows. This is the quiet path this
  entry leaves open, and it is the session's call to name it and not to throw for it: the block
  cannot tell whether the tsconfig's aliases matter to the project.

**What this entry does not reach.** The presets `withTypescript` and `withVue` write a resolver
setting of their own, for the import rules, under `import-x/resolver`, and they write the same
absolute tsconfig path there under `project`. RES-6 keeps them out of this work, and this entry
does not change that. So under a folder with one of the characters, with ESLint run from below
`rootDir`, a config that has a preset before the factory still reports
`import-x/no-unresolved` on every aliased import, as it does today. That was run, in `app (v2)`
with `withTypescript` and `withArchitecture`: with `project` the forbidden aliased import gave that
error and no boundaries error; with RES-9's shape it gave that error and the boundaries error.
From `rootDir` itself the file gave the boundaries error and no `import-x/no-unresolved`, under
either shape. It is a loud failure, it is not new,
and fixing it belongs to the presets, in work of its own. What this entry changes is the boundaries
check, and DOC-5 and REL-6 say no more than that.

**What the design leaves.** One kind of config fails where the block writes `tsconfig.configFile`:
one that also sets `project` by hand, in a block of its own before or after the factory. ESLint
merges the two blocks (Risks), so the resolver gets both keys, and it cannot use them together:
with `tsconfig.configFile` set, it skips the step that turns `project` into a list of tsconfigs, and
later treats `project` as that list. What lint then reports, under `boundaries/dependencies`, on
every file and with no import checked:

- `Resolve error: TypeError: projects.map is not a function`, when `project` is a string. This was
  run through ESLint. Run against the resolver, an array that names a tsconfig whose `include`
  leaves the linted file out ends in the same error.
- `Resolve error: Cannot resolve tsconfig at path: <path>`, when `project` is an array that holds a
  glob pattern or a folder. This was run through ESLint too.

An array that names a plain tsconfig file that covers the linted file still works, and the
hand-written value then applies.

The failure needs two things at once: a tsconfig whose path has one of RES-9's characters, and a
`project` set by hand. Without the first, the block writes `project` as approved and the
hand-written block works as it does today. Without the second, there is nothing to clash. The
owner chose this design without a rule that would say the error more clearly, because it takes
both; DOC-5 and REL-6 name the case and the fix. The fix is to delete the hand-written `project`
and let the factory name the tsconfig. When the hand-written `project` named one tsconfig other
than the default, that path goes into `tsconfigPath`. When it named several, `tsconfigPath` cannot
hold them, and deleting the key alone would leave the aliases of all but one unresolved, with no
message; the fix there is one tsconfig that lists the others under `references`, named as
`tsconfigPath`. The resolver follows `references` under either key, as the runs above showed.

An array `project` can also end in a third message, `The tsconfig path must be absolute`, when an
entry is a relative path; that was run against the resolver.

The same clash can come without a hand-written block, when two of the three factories are in one
config and only one of their tsconfig paths has a character. Their blocks have no `files` key, so
the later one already replaces the earlier one's `boundaries/*` settings and rule; two of them in
one config is not a setup the package supports, and this entry does not make it one.

Some configs with both lint correctly today and stop with this entry, and they are named here so
that approving the entry is approving that. Today the hand-written `project` replaces the
factory's, so such a config works whenever the resolver ends on a tsconfig that carries what the
project needs. Three ways it does:

- The hand-written `project` is written without any of the characters, as a relative path such as
  `./tsconfig.app.json` is. The resolver does not misread it.
- ESLint runs from outside the folder whose name has the characters. The resolver keeps a
  `project` that has them, as the reproduction showed.
- The tsconfig is the default `tsconfig.json` at `rootDir` and ESLint runs from `rootDir`. If the
  resolver drops the `project`, its fallback finds the same file.

With this entry the factory writes `tsconfig.configFile` for that path, and the two keys clash as
above, in all three. That crosses the anti-goal "a change to what `withWorkspace` reports for a
project whose config builds and lints correctly today", for configs with both conditions, and it
is one more change to `withWorkspace` than RES-5c lists. It fails on every file, with an error, so
the anti-goal on quiet failures is kept. Because the path is each checkout's own, the same config
can lint on one machine and report the resolver's error on another whose checkout sits under such
a folder.

This entry changes how four items of the Risks section read:

- **A project already has a hand-written `import/resolver` block.** It holds as written where the
  block writes `project`. Where the block writes `tsconfig.configFile`, a hand-written `project` is
  the failure described above, and any other key such a block sets still applies.
- **The probe cannot tell that a tsconfig was dropped.** Its last clause is wrong: folder names with
  glob characters do make the resolver drop a `project`, from a working directory inside such a
  folder, and so does a backslash in a folder's name. RES-9 handles both by writing no `project`
  for such a path, so there is nothing to drop. For every other path the item holds.
- **With no `project`, the TypeScript resolver looks for a tsconfig in the working directory.** That
  item is about a block that names no tsconfig at all (RES-5b). RES-9's second shape has no
  `project` key but does name its tsconfig, so the item does not apply to it.
- **The probe and the plugin could use different copies of the TypeScript resolver.** It gains a
  case: a project's own copy of the resolver at a version other than 4.4.5 may not know
  `tsconfig.configFile`, and would then follow the working directory's default tsconfig for such a
  path, from every working directory. That is not checked, because only 4.4.5 is installed. It is
  a second quiet path this entry leaves open, beside the one for `*`. The guide already tells a
  project that installs the resolver itself to install major version 4.

One more consequence of the backslash rewrite belongs to the approved RES-5, and was not named
there. A `tsconfigPath` written with backslashes as separators, such as `config\tsconfig.json`,
works with `withWorkspace` on Linux and macOS today, because the resolver turns them into slashes;
that was run. Under RES-5 the factory looks for the file as written, finds none, and throws, naming
the path. A path written with forward slashes works on every system, and REL-6 says so.

The order of building matters for the proof TST-3 asks for. The code on the branch throws for a
path such as the fixture's when the working directory is inside it, because of the check commit
92b6885 added. So RES-10 comes first: the check and its test are removed. Then TST-12's test is
written and seen to fail because no boundaries error is reported, while the block still writes
`project` for every path. Then RES-9 is built, and the test passes.

- **RES-9** Adds to RES-2. When there is a tsconfig, the block chooses the key by the tsconfig's
  path as it would write it, which is absolute when `rootDir` is, as every guide has it. When that
  path has none of the characters `*`, `?`, `(`, `[` and `{`, the block writes what RES-2 says,
  with `project`. When it has one or more, the block writes
  `{ typescript: { alwaysTryTypes: true, tsconfig: { configFile: <that path> } } }`, with no
  `project` key. A backslash counts as one of the characters where it is not the path separator,
  which the block reads from Node's `path.sep`: it counts on Linux and macOS, and not on Windows,
  where every path has backslashes and the resolver reads them as it should. The test is on the
  characters alone. That is wider than what the resolver reads as a pattern, since `[` and `{` make
  one only when closed, and on purpose: it needs no call into the resolver and no working
  directory. The list is no wider than that, because the other key has one cost, the clash with a
  hand-written `project` described above: the closing characters `)`, `]` and `}` are left out,
  since none makes a pattern without its opening one. A relative `rootDir` is not covered: a path
  that starts with `!` is read as a pattern too, and no absolute path starts with one. The choice is made by one function of the path and the separator, so that it
  can be tested on strings (TST-13). Its name and its file are left to the builder; its module
  exports it for the test, and `src/index.ts` does not (RES-7). RES-5a's probe is called with the options the block is about
  to write, whichever they are. RES-4 holds for a path with none of the characters. For a path with
  one, `withWorkspace`'s config differs from today's in this setting, and a project that today
  quietly loses its tsconfig from inside the folder keeps it.
- **RES-10** `boundariesBlock` has no check of which tsconfig the resolver will follow. The check
  commit 92b6885 added, the function `assertResolverKeeps` in src/boundaries-block.ts, is removed
  with the test of its error, "a tsconfig the resolver drops throws, naming the factory and the
  path" in `__tests__/boundaries-block.test.ts`. The block does not ask the resolver for its
  normalized options, reads no working directory, and has no error for a folder name. The ways a
  config throws while it is built are RES-5 and RES-5a, as RES-5c lists them, and the block's doc
  comment names those and no other (DOC-3).
- **TST-12** A tsconfig whose path has one of the characters works, tested through ESLint. The
  fixture folder `__tests__/fixtures/glob-(v2)/`, which commit 92b6885 added with a
  `tsconfig.app.json`, gains layers, an alias in that tsconfig, and a file with a forbidden aliased
  import. The folder holds no `tsconfig.json` and no `jsconfig.json`: the resolver's fallback would
  find one that carried the alias, and the test would pass with `project` too. For the same reason
  no preset is in the config under test, since a TypeScript preset needs a `tsconfig.json` at its
  root. The files are TypeScript, and the config is one block that sets typescript-eslint's parser
  for them, then `withArchitecture` naming that tsconfig. With the working directory inside the folder, the file reports a
  `boundaries/dependencies` error that is not a resolve error (TST-10). A test may put the working
  directory there by replacing `process.cwd` for the run, as the test RES-10 removes does; setting
  only ESLint's `cwd` option is not enough, and such a test would pass with `project` too. The
  builder sees this test fail for the reason TST-3 gives, in the order set out above.
- **TST-13** The choice between the two keys is tested in two ways. The function RES-9 asks for is
  tested on strings: a path with each of the five characters that count everywhere, a path with a backslash and `/` as
  the separator, a path with a backslash and `\` as the separator, and a path with none. The first
  six choose `tsconfig.configFile`; the last two choose `project`. That covers the Windows half of
  RES-9 on the Linux machines CI runs on. And against `boundariesBlock`, for the tsconfig under
  `glob-(v2)`, the returned block's setting is RES-9's second shape and has no `project` key; this
  is the existing test "a tsconfig under a folder with glob characters in its name is followed from
  another working directory", which expects `project` today and changes. Every other existing test
  that reads `project` stays as it is (TST-5, TST-6, TST-8). Those tests build their paths under
  the checkout, so they hold where the checkout's own path has none of the characters, as it does
  in CI; in a checkout under such a folder they would expect the wrong key, and this entry does not
  change that. Such a checkout already fails the behavior tests today, where the resolver drops the
  tsconfig, so it is not a setup that works and is lost.
- **DOC-5** The three guide pages say, where they speak of the resolver, what a project needs to
  know when its tsconfig's path has one of RES-9's characters, which in practice means a folder
  above it has: under "Resolving imports" on `site/guide/boundaries.md` and
  `site/guide/modularity.md`, and in the resolver note on `site/guide/workspace.md`. They name the
  five characters, and the backslash as one more on Linux and macOS, and say that the boundaries
  check follows the tsconfig for such a project from any working directory. They say that a
  hand-written `import/resolver` block beside one of these factories should not set `project` at
  all, since whether it works depends on where each checkout sits, which the config's author
  cannot know. They quote the error a `project` string gives,
  `Resolve error: TypeError: projects.map is not a function`, say that an array can give other
  `Resolve error` messages, and give the fix in both its forms, for one tsconfig and for several,
  as set out above. They also name the limit for a folder with `*` in its name.
- **REL-6** The pull request's description says, beside what REL-2 has it say, that for a project whose
  tsconfig's path has one of RES-9's characters, which it lists, the boundaries check now follows
  the tsconfig from any working directory, `withWorkspace` included, that the presets' own
  import rules are not changed by this, and that a hand-written `project` in such a project has to
  go, with the error it gives until then and the fix in both its forms. It names the limit for a
  folder with `*` in its name, and says that a `tsconfigPath` is written with forward slashes. The
  commits that change `src/` for this entry are `fix:`
  commits (REL-1).
- **REL-7** Narrows REL-1's choice of merge: this pull request is merged as a squash, with a title
  that is a `fix:`, and not with a merge commit. The reason is the branch's history. It holds the
  commit that added the error, `fix: refuse a tsconfig the resolver would quietly drop` (92b6885),
  and will hold the commit that removes it for RES-10. With a merge commit release-please counts
  every commit, so the patch release's changelog would list a fix the release does not have, and
  then its removal. Rewriting the branch to drop the commit is not the way: the reviews and the
  records on the work item name its commits. A squash gives the changelog the one title.
  Release-please also reads a line at the bottom of a commit message that is itself a commit
  subject as one more entry, so the squash's message keeps no such line from the list of commits
  GitHub offers. This repository's pull requests have been merged with merge commits until now, so
  the merge is a step the owner takes differently for this one; it is the session's call. The owner
  is told in two places. The pull request's description opens with the instruction to squash and
  the reason. And once this entry is approved, the plan's last task, the owner's check of the pull
  request, has its check line and its list of what the description says brought up to date with
  REL-6 and this requirement: its check line stops allowing a merge commit. That is a change to the
  plan's wording and to no code.
