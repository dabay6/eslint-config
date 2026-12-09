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

Once the plan was built, its code was reviewed: a fresh reader read the change, and a second
session, the fixer, settled what the reader found. The reader found a case the Risks section says
does not exist, and the fixer reproduced it by running it. The TypeScript resolver reads a `project`
path as a glob pattern when the path has characters such as `(`, a closed `[ ]`, `*`, `?`, or braces
that hold a `,` or `..`. When ESLint's working directory is the folder whose name has those
characters, or a folder below it, the pattern matches nothing. The resolver then drops the tsconfig
with no message and follows the `tsconfig.json` or `jsconfig.json` of the working directory, or
none. RES-5 does not catch this, because the file is on disk, and RES-5a's probe does not either,
because a relative lookup works without a tsconfig. The project's `paths` aliases are lost and lint
passes, which is the quiet failure the anti-goals rule out.

The spike's round with such folder names did not show it. From outside the folder the path matches
itself, and from inside the spike used the folder's own `tsconfig.json`, which is also where the
resolver's fallback lands. In the reproduction, a folder named `app (v2)` held a `tsconfig.app.json`
that maps `@/*`. With that file as `project`, the resolver found an aliased import from the folder
above and from an unrelated folder, and did not find it from `app (v2)` or below, while RES-5a's
probe found its file every time.

The fixer first made the case an error (commit 92b6885): the block asked the resolver which tsconfig
it would follow and threw when that was not its own. The review of this entry's first draft showed
who that error stops: any project under such a folder that names a tsconfig other than the default,
or that runs ESLint from a folder below `rootDir`, with renaming a folder as the main way out. It
also showed that the block could stop causing the failure. The owner chose that, and this entry
records it. The IDs RES-8, TST-11, DOC-4 and REL-5 named the error in that first draft and are not
used.

The resolver reads only the `project` key as a pattern. It also takes the tsconfig under another
key, `tsconfig.configFile`, which it never reads as a pattern, and a single `project` ends as that
key inside the resolver anyway. This was run before the choice was made:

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

The cost falls on a config that sets `project` by hand in another block. ESLint merges that block
with the factory's (Risks), so the resolver gets `tsconfig.configFile` and `project` together. Run
through ESLint, with `project` written as a string, which is how the resolver's README writes it,
every file reports `Resolve error: TypeError: projects.map is not a function` under
`boundaries/dependencies`, and no import is checked. With `project` written as an array, the
hand-written value still applies and the forbidden import is reported. So RES-4's last sentence and
the Risks sentence that a hand-written block "keeps deciding `project`, as today" stop being true
for a string. Such blocks exist only in configs written before this fix, where the block was the
only way to make boundaries resolve aliases; the package has no outside users yet (the owner's
decision on release order), and REL-2 already tells those configs to delete the key. The owner
asked that such a config get an error that says what to do, and did not ask for the block to be
repaired for the user. The factory cannot throw for this while the config is built, because it
cannot see the blocks that come after it, so the error comes at lint time (RES-11).

Two more sentences of the Risks section change with this entry. Folder names with glob characters
do make the resolver drop a `project`, from a working directory inside such a folder. And the item
"The probe cannot tell that a tsconfig was dropped" no longer applies to the block's own setting,
which has no `project` to drop.

- **RES-9** Replaces what RES-2 says the block writes when there is a tsconfig. It is
  `{ typescript: { alwaysTryTypes: true, tsconfig: { configFile: <that path> } } }`, with no
  `project` key. The rest of RES-2 stands: with no tsconfig the block writes
  `{ typescript: { alwaysTryTypes: true } }`, and the block has no `files` key. RES-5a's probe is
  called with the options this requirement writes. This also replaces the last sentence of RES-4:
  for the same options and a tsconfig that exists and loads, `withWorkspace`'s config differs from
  today's in this one setting, and resolves the same imports.
- **RES-10** The check commit 92b6885 added comes out of `boundariesBlock`: it does not call the
  resolver's `normalizeOptions`, reads no working directory, and has no error for a folder name.
  The ways a config throws while it is built are RES-5 and RES-5a, as RES-5c lists them.
- **RES-11** The block reports a hand-written `project` that the resolver cannot combine with
  RES-9's setting. It carries one rule of its own for this, turned on as an error. For each file
  linted, the rule reads the merged `settings['import/resolver'].typescript`. When that has both a
  `tsconfig.configFile` and a `project` that is a string, the rule reports one error on the file.
  The error starts with the factory's name, quotes the `project` value, and says the two ways to
  fix it: delete that `project` key, or pass the path to the factory as `tsconfigPath` and then
  delete the key. It reports the same whether the hand-written block sits before the factory or
  after it. It reports nothing when `project` is an array, when there is no `project`, or when the
  block wrote no tsconfig (RES-5b), since in each of those the resolver works. The resolver's own
  `Resolve error` still appears beside the rule's error; nothing the block writes can stop it. The
  rule lives in a plugin that only these blocks use: it is not one of the exported `dabay6` plugin's
  rules, has no page in the rule docs, and is not meant to be turned on or off by hand. That is the
  session's call: a public rule would be a new feature in a release that ships as a fix. Left to
  the builder: the plugin's name, the rule's name, and how the rule learns the factory's name. One
  thing binds: every block the three factories return carries the same plugin object under that
  name, because ESLint refuses two different objects under one plugin name.
- **TST-12** A glob-named folder works. A fixture folder with `(` and `)` in its name holds layers,
  a tsconfig that is not the default file and maps an alias, and a file with a forbidden aliased
  import. Linted with a factory that names that tsconfig, with the working directory inside the
  folder, the file reports a `boundaries/dependencies` error that is not a resolve error (TST-10).
  This test fails when the block writes `project`. The test commit 92b6885 added for its error is
  removed with the error.
- **TST-13** Every test that reads the block's resolver setting reads RES-9's shape: the TST-5
  cases, TST-6's tests that `tsconfigPath` reaches the block, and `withWorkspace`'s existing tests
  of the three path cases, which TST-6 and TST-8 otherwise hold as they are. One of the TST-5 cases
  also checks that the block has no `project` key.
- **TST-14** RES-11's rule is tested through ESLint, with a factory and a hand-written block in one
  config. With `project` as a string after the factory, and again before it, the file reports the
  rule's error, and the test checks that the message starts with the factory's name and names
  `project` and `tsconfigPath`. With `project` as an array, the rule reports nothing and the
  forbidden aliased import is still reported. With a block that sets only `extensions` (TST-9's
  fourth case), and with a factory that found no tsconfig beside a string `project`, the rule
  reports nothing.
- **DOC-5** The three guide pages say what RES-11 means for a config: a hand-written
  `import/resolver` block must not set `project` as a string beside one of these factories, what the
  error says, and the fix. They say it where they speak of the resolver: under "Resolving imports"
  on `site/guide/boundaries.md` and `site/guide/modularity.md`, and in the resolver note on
  `site/guide/workspace.md`. A block that sets other keys, such as the `extensions`
  list for `.vue` files, stays supported, and the pages keep saying so.
- **REL-6** The pull request's description says, in place of REL-2's advice on a hand-written
  `import/resolver` block: a `project` string in such a block now has to go, lint says so on every
  file until it does, and the path belongs in `tsconfigPath` when it is not the default. It also
  says that the setting the three factories write names the tsconfig under `tsconfig.configFile`,
  for anyone who reads that setting. The commits that change `src/` for this entry are `fix:`
  commits (REL-1).
