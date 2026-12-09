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

| Forbidden import | Today | With the setting |
|---|---|---|
| Relative, to a `.ts` file, extension written | reported | reported |
| Relative, to a `.ts` file, extension left off | not reported | reported |
| `@/` alias, to a `.ts` file, extension written or left off | not reported | reported |
| `#` alias from package.json `imports` (a plain string target), to a `.ts` file | not reported | reported |
| `@/` alias written inside a `.vue` file, to a `.ts` file | not reported | reported |
| Relative, to a `.vue` file, extension written | reported | reported |
| `@/` alias, to a `.vue` file, extension written | not reported | reported |
| `@/` alias, to a `.vue` file, extension left off | not reported | not reported |
| `@/` alias in a JavaScript file, aliases in `jsconfig.json`, setting names that file | not reported | reported |
| The same, setting names a file that is not on disk | not reported | not reported |
| Any of the `.ts` rows, setting names a tsconfig cut off mid-file | as above | not reported, the first row included |
| Any of the `.ts` rows, setting names a tsconfig whose `extends` file is missing | as above | every file reports `Resolve error: Tsconfig not found` |

A tsconfig with comments and trailing commas resolved like a plain one. Three rows matter most:

- The tenth and eleventh are quiet failures, and the eleventh is worse than today, because it stops
  the check on relative imports that works now. RES-5 turns both into errors.
- The eighth is the one case this work leaves unresolved: it is reported only when the resolver
  object also lists `.vue` among its `extensions`.
- The twelfth shows that when the TypeScript resolver fails loudly, the message comes out under the
  `boundaries/dependencies` rule. A test that only counts that rule's errors would pass on it
  (TST-10).

Why now: the package is published today, at version 9.5.0, to GitHub Packages, where only the owner's
own projects can install it. Work item `2026-11-10-go-public-npm` is about to move it to the public
npm registry. Fixing this bug turns a passing lint red in any project with a hidden violation. While
the only users are the owner's own projects, that can ship as a plain fix. After the launch it would
be a breaking change for strangers.

## Goals, non-goals and anti-goals

**Goals:**

- With `withArchitecture` or `withModularity` in a config, a forbidden import fails lint however it
  is written, aliased or relative, extension written or not, with no resolver settings written by
  the user.
- One rule decides which tsconfig the boundaries plugin resolves with, written once and shared by all
  three boundary factories.
- A tsconfig the factory cannot find or read is an error the user sees, not a lint that passes.
- It ships as a fix, before the package has outside users.

**Non-goals:**

- Replacing `eslint-plugin-boundaries` with a plugin of the project's own. That is queued as work
  item `2026-12-08-own-boundaries-plugin` (the owner's call).
- Any change to `eslint-plugin-boundaries` itself.
- `withTypescript` or `withVue` writing `import/resolver`. The owner dropped this after the idea
  review (see Alternatives considered).
- An aliased import of a `.vue` file written without its extension, such as `@/components/card` for
  `card.vue`. It is not resolved today and stays unresolved, because the resolver object the
  boundaries block writes lists no `.vue` extension. Every other import that involves a `.vue` file
  is in scope and resolves (the spike table in Intent; TST-9). This is a known limit and the
  session's call: Vue's own tooling expects the extension to be written, so the case is rare, and
  listing `.vue` would add an `extensions` key to what `withWorkspace` emits. DOC-1 documents it.
- A way to turn the resolver off. A project whose aliases live in a file the default does not find
  names it with `tsconfigPath`.
- A note under `docs/migrations/`. The package has no outside users to migrate (the session's call).

**Anti-goals,** failures even if it technically works:

- A lint that still passes on a forbidden import because the resolver quietly resolved nothing. That
  is the bug this work removes, so no known path through the change may bring it back. The paths
  found are closed by RES-5; the Risks section names the ones that are not.
- The tsconfig path rule copied into each factory, where the copies can drift apart.
- A change to what `withWorkspace` emits for a project that has a `tsconfig.json` at `rootDir`, or
  that names an existing file with `tsconfigPath`.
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
  `boundariesBlock` read them from there.
- **RES-2** `boundariesBlock` always writes `settings['import/resolver']`, as
  `{ typescript: { alwaysTryTypes: true, project: <the path from RES-1> } }`. That is the object
  `withWorkspace`'s block carries today. The block keeps having no `files` key, so the setting applies
  to every file the block lints, JavaScript files included.
- **RES-3** `withArchitecture` and `withModularity` each take an optional `tsconfigPath` option and
  pass it to `boundariesBlock`. It has the same name and meaning as `withWorkspace`'s (the owner's
  call).
- **RES-4** `withWorkspace` passes its `tsconfigPath` to `boundariesBlock` and no longer works the path
  out itself. For the same options and a tsconfig that exists, the config it returns is the same as
  today's.
- **RES-5** `boundariesBlock` throws while the config is being built in three cases: a `tsconfigPath`
  was given and is not a file on disk (a folder does not count); none was given and neither default
  file exists; or the file it arrives at does not parse as JSON with comments and trailing commas
  allowed, which is what a tsconfig may contain and what `jsonc-parser`, already a dependency, reads.
  The error starts with the factory's name, as the package's existing errors do
  (`withArchitecture: ...`), and names the path or paths it looked at and the `tsconfigPath` option
  as the way to name another file. It applies to all three factories. This is the session's call.
  The reason is what the TypeScript resolver does in these cases:
  `eslint-import-resolver-typescript` 4.4.5 drops a `project` path that is not a file on disk and
  falls back, with no message, to a `tsconfig.json` or `jsconfig.json` in the working directory, or to
  none (its `lib/normalize-options.js`); and with a tsconfig it cannot parse it resolves nothing, with
  no message (the spike). Those are the quiet failures this work removes.
- **RES-5a** `withWorkspace` changes in these ways and no others. With no `tsconfig.json` at `rootDir`
  and no `tsconfigPath`: with a `jsconfig.json` there, its block names that file (RES-1a); with
  neither file, it throws. With a `tsconfigPath` that is not a file on disk, or a file that does not
  parse, it throws. In each of these cases it returns a config today, and the TypeScript resolver
  then quietly resolves with the wrong tsconfig or none.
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
- **TST-2** The same for `withModularity`: a module imports another module's internals through the
  alias (forbidden) and another module's public root through the alias (allowed), linted with
  `withTypescript` and `withModularity({ rootDir })` and nothing else.
- **TST-2a** The TST-2 fixture also holds a forbidden import written with a package.json `imports`
  alias (`#...`), and it reports a `boundaries/dependencies` error too, so the goal holds for both
  kinds of alias. The fixture has a package.json of its own that declares the alias with a plain
  string target.
- **TST-3** The forbidden-import assertions of TST-1, TST-1a, TST-2, TST-2a and TST-4, and the two
  aliased ones of TST-9, are run once against the code before
  the change, and fail there because no boundaries error is reported, not because of a crash or a
  parse error. The builder writes these tests and runs them before changing any file under `src/`,
  and records the command and the output it saw fail, in the pull request description at the least.
  That observed run is the proof that resolving the alias is what makes the tests pass.
- **TST-4** A factory works without `withTypescript`, in a JavaScript project: a fixture with no
  `tsconfig.json`, whose alias is in a `jsconfig.json`, holds a JavaScript file with a forbidden
  aliased import. The factory's output is the whole config, with no preset before it and no
  `tsconfigPath`, and the file reports a `boundaries/dependencies` error. Either `withArchitecture`
  or `withModularity` is enough.
- **TST-5** The rule is tested once, against `boundariesBlock`: the `project` in the returned block
  for `tsconfigPath` relative, absolute, and left out with a `tsconfig.json`, with only a
  `jsconfig.json`, and with both (RES-1, RES-1a); and every throw of RES-5 (a named file that is
  missing, a named folder, neither default file, a file that does not parse), each message
  containing the path it looked at. A tsconfig with comments and trailing commas does not throw. The
  existing `alias-broken` and `ts-jsonc` fixtures hold a tsconfig of each kind.
- **TST-6** Each of the three factories has a test that its `tsconfigPath` reaches the block (the
  returned block's `project` is the file named) and a test that the RES-5 error starts with that
  factory's name.
  `withWorkspace`'s existing tests of the three path cases stay, changed only as TST-8 says.
- **TST-7** The existing behavior tests keep their assertions unchanged:
  `architecture-behavior.test.ts`, the behavior part of `modularity.test.ts`,
  `workspace-behavior.test.ts`, `boundaries-characterization.test.ts` and
  `workspace-mechanism.test.ts`. They prove that relative imports are still checked as before. One
  setup changes: `workspace-mechanism.test.ts` appends a hand-written `import/resolver` block after
  `boundariesBlock`. That block is removed and the assertions kept, so the test exercises the
  resolver `boundariesBlock` now writes.
- **TST-8** Tests that pass a made-up root folder (`/r`, `/abs/root`) or name a tsconfig that is not
  on disk (the relative and absolute cases in `workspace.test.ts`) change only as far as RES-5
  forces: they point at a real folder or file, and the path each expects changes with it. What they
  check stays: the `boundaries/elements` setting, the rule's options, and how a path is worked out.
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
  is for, how a relative and an absolute path are read, and the default. Each page also says that
  imports the plugin could not resolve before, aliased ones and relative ones written without an
  extension, are checked with no resolver settings of the user's own, that a missing
  or unreadable tsconfig is an error, that a `jsconfig.json` is found when there is no
  `tsconfig.json`, and that this option and not `withTypescript`'s `tsconfigRootDir` decides which
  file the boundaries plugin resolves with. Each page gives the `.vue` limit and its workaround: an
  aliased import of a `.vue` file is checked only when its extension is written, unless the project
  adds a block after the factory that sets the resolver's `extensions` to the list in the Risks
  section. And each names the one error a user may meet from the install itself,
  `Resolve error: unable to load resolver "typescript"`, with its fix: install
  `eslint-import-resolver-typescript` in the project.
- **DOC-2** `site/guide/workspace.md` is corrected where RES-5a changes what it says: the
  `tsconfigPath` row of its options table and its resolver note both give the default as
  `<rootDir>/tsconfig.json`, and now give the RES-1a default and say that a missing or unreadable
  file is an error. Nothing else on that page changes.
- **DOC-3** The new option has a doc comment on `WithArchitectureOptions` and `WithModularityOptions`
  that says what it does for that factory: it names the tsconfig whose aliases the boundaries plugin
  follows, how a relative and an absolute path are read, and the default. The comment on
  `WithWorkspaceOptions` gets the new default. The comments in `boundariesBlock` and its options
  type describe the new behavior.

### Release

- **REL-1** The commits that change `src/` are `fix:` commits, and no commit on the branch is a
  `feat:` or carries a breaking-change marker (the owner's call). The merge keeps that: a merge
  commit, or a squash whose title is a `fix:`. Releases here are made by release-please (`.github/workflows/release.yml`): after a
  merge to `main` it opens a release pull request, and merging that one publishes. From `fix:`
  commits alone it makes a patch release. It counts every commit on `main` since the last release,
  so the release is a patch only if nothing else unreleased there is a `feat:`; this work adds
  nothing that would make it more than a patch.
- **REL-2** The pull request's description names the new `tsconfigPath` option on `withArchitecture`
  and `withModularity`, because a patch release's changelog lists no new options. It says that lint
  may now report `boundaries/dependencies` errors on imports it could not resolve before (aliased
  imports, and relative imports written without an extension), and that these are real violations. It says what to do with a hand-written `import/resolver` block: if
  it named a tsconfig other than the default, pass that path as `tsconfigPath`; then delete from it
  the `project` and `alwaysTryTypes` keys the factory now sets, and the block itself if nothing is
  left. It closes issue #11.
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
- **Writing `import/resolver` only when the tsconfig exists.** Rejected: a project with a mistyped
  path, or with no `tsconfig.json` at its root, would get the old bug back with no message.
- **Fixing the plugin upstream, or writing a plugin of the project's own.** Either is far larger than
  this bug. The second is queued as its own item.

## Risks

- **The owner's own projects turn red on upgrade.** A project that never wrote the resolver block has
  unchecked imports today, the aliased ones and the relative ones without an extension, and some
  will be real violations. That is the fix working. REL-2
  says so where the owner will read it, and REL-3 makes sure no stranger meets it.
- **A project already has a hand-written `import/resolver` block.** ESLint merges the `settings` of
  every block that applies to a file, key by key at every depth, and where two blocks set the same
  key the later one wins (`deepMerge` in ESLint's `lib/config/flat-config-schema.js`). So a
  hand-written block after the factory keeps deciding `project`, as today, and any other key it
  sets, such as an `extensions` list or a second resolver, still applies wherever the block sits. A
  block before the factory loses only its `project` to the factory's, which matters only when it
  named a different tsconfig. Wherever the block sits, the factory still looks for its own file
  first: if neither default file exists and no `tsconfigPath` is given, the config throws (RES-5),
  even though the hand-written block names a file that is there. REL-2 gives the fix: move the path to `tsconfigPath` and drop the keys the factory now sets. A
  block that sets other keys stays, and stays supported. No test pins the `project` case, because no
  setup needs a hand-written `project` any more.
- **A project has neither `tsconfig.json` nor `jsconfig.json` at `rootDir`.** Its config now throws
  (RES-5). When its config file is elsewhere, the error names the option that fixes it. When it has
  no such file at all, it has to add one: there is no way to turn the resolver off (a non-goal). That
  breaks one setup that works today, a JavaScript project with only relative imports, which the
  plugin checks without a resolver. Accepted as the session's call: the guide presents
  `withArchitecture` for React apps and `withModularity` for plain-TypeScript projects, both of which
  have a `tsconfig.json` already, and an error is the only outcome that cannot hide an unchecked
  import.
- **`withTypescript`'s `tsconfigRootDir` and the factory's `rootDir` can name different folders,** so
  the two plugins can resolve with different tsconfigs. This is already true of `withWorkspace`.
  DOC-1 says which option decides for boundaries.
- **The existing relative-import tests could change behavior** once the TypeScript resolver handles
  every import in those fixtures. TST-7 holds them fixed.
- **Two plugins each set up the TypeScript resolver.** `eslint-plugin-import-x` reads
  `import-x/resolver` and the boundaries plugin reads `import/resolver`, so with `withTypescript` in
  the config the same tsconfig may be loaded once for each. The cost has not been measured. It is
  accepted because `withWorkspace` has worked this way since it shipped.
- **A tsconfig can fail to load in ways RES-5 does not check.** RES-5 covers a missing file and one
  that does not parse. A tsconfig whose `extends` names a missing file fails loudly: every linted
  file reports `Resolve error: Tsconfig not found` (the spike). Other ways a tsconfig might fail
  inside the TypeScript resolver were not tried, and the resolver's source shows it swallows errors
  other than that one (`lib/index.js`), so a quiet failure there cannot be ruled out. One more is
  known from its source and not closed: a path with glob characters in it, such as brackets in a
  folder's name, is expanded as a pattern and may match nothing, which ends in the same quiet
  fallback as a missing file. `withWorkspace` has both limits today.
- **The TypeScript resolver has to be loadable from the project.** The boundaries plugin loads it by
  name, looking first from the file being linted and then from its own helper package
  (`node_modules/eslint-module-utils/resolve.js`), never from this package. With a flat install such
  as npm's, where this package's dependencies sit at the top of `node_modules`, it is found; that is
  the only layout checked, and the one `withWorkspace` has relied on. Where it is not found, lint
  fails loudly on every file with `Resolve error: unable to load resolver "typescript"`. DOC-1 gives
  the fix.
- **A package.json `imports` alias with conditional targets is untested.** The package's alias
  discovery and the TypeScript resolver try conditions in different orders (src/alias-map.ts;
  the resolver's `lib/constants.js`), so for a target written as a conditions object they could pick
  different files. TST-2a uses a plain string target.
- **One kind of Vue import stays unchecked:** an aliased import of a `.vue` file with the extension
  left off (a non-goal). A project that writes imports that way can add an `extensions` list in a
  block of its own after the factory (see the hand-written block risk above). A list given there
  replaces the TypeScript resolver's defaults, so it has to be the full list with `.vue` added. The
  spike used the one `withVue` already sets for the other plugin (src/vue.ts):
  `['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue']`, and it resolved them. DOC-1 gives
  that list and TST-9 pins it.
- **The spike used parser-only config blocks, not the presets.** TST-1, TST-2, TST-2a, TST-4 and TST-9 run
  the same cases with the real presets in the config. No preset writes `import/resolver` (RES-6), so
  the results should hold. If one of those tests fails for a reason the builder cannot fix inside
  this spec, the builder stops and raises it with the owner, and does not weaken or drop the test.
  One known difference between setups: src/typescript.ts records a case where the TypeScript
  resolver does not resolve a `#` import, for workspace packages under TypeScript 6. The spike's `#`
  alias pointed inside the same package.

## Left to the builder

- The fixtures for every test requirement: new folders, or the existing `arch-app`, `mod-pkg`,
  `alias-js` and `vue-app` fixtures under `__tests__/fixtures/` extended, as long as TST-7 holds.
- Where the two default file names live so that alias discovery and `boundariesBlock` share them
  (RES-1a): today they are the unexported `CONFIG_FILES` constant in src/alias-map.ts.
- The wording of the RES-5 error, within what RES-5 says it names, and how `boundariesBlock` learns
  the factory's name for it.
- The layout of the new text on the guide pages: an options table, a note, or both.
