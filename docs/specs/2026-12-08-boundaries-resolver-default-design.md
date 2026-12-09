# Boundaries presets resolve aliased imports by default

**Status:** draft.

**Work item:** `2026-12-08-architecture-resolver-project`. Answers GitHub issue #11.

**Terms used here:**

- **The session's call:** a choice made by the AI session that wrote this spec, rather than by the
  owner. The owner checks these when approving the spec.
- **The boundary factories:** `withArchitecture`, `withModularity` and `withWorkspace`. Each returns
  one config block that turns on `eslint-plugin-boundaries`, the plugin that checks which folder may
  import which.
- **The boundaries block:** that config block. All three factories build it with the internal
  function `boundariesBlock` (src/boundaries-block.ts).
- **An aliased import:** an import written through an alias in place of a relative path such as
  `../store/app.store.ts`. The package knows two kinds (`site/guide/import-paths.md`): a tsconfig or
  jsconfig `paths` alias, such as `@/store/app.store.ts`, and a package.json `imports` alias, such as
  `#store/app.store.ts`.
- **The resolver:** the code that turns an import's text into the file it points at. The plugin can
  only check an import once it knows that file.

## Intent

`eslint-plugin-boundaries` 6.0.2 finds its resolver in one place: the ESLint setting
`import/resolver`. Without that setting it resolves relative imports only, and it treats an import it
cannot resolve as outside the project, so it reports nothing for it.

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

So a project that uses `withArchitecture` or `withModularity` gets no check on aliased imports unless
it writes an `import/resolver` block by hand. This is worse than it sounds. The
`dabay6/no-relative-parent-import` rule, on in `withTypescript`, requires an alias for any import that
climbs a folder, and almost every import from one layer or module to another climbs. In such a project
nearly every import the factories exist to check goes unchecked, and lint passes. The existing
behavior tests pass only because their fixtures use relative imports.

Why now: the package is about to be published to npm for the first time (work item
`2026-11-10-go-public-npm`). Fixing this turns a passing lint red in any project with a hidden
violation. Today the only users are the owner's own projects, so it can ship as a plain fix. After the
launch it would be a breaking change for strangers.

## Goals, non-goals and anti-goals

**Goals:**

- With `withArchitecture` or `withModularity` in a config, a forbidden aliased import fails lint, with
  no resolver settings written by the user.
- One rule decides which tsconfig the boundaries plugin resolves with, written once and shared by all
  three boundary factories.
- A tsconfig the factory cannot find is an error the user sees, not a lint that passes.
- It ships as a patch release before the package has outside users.

**Non-goals:**

- Replacing `eslint-plugin-boundaries` with a plugin of the project's own. That is queued as work
  item `2026-12-08-own-boundaries-plugin` (the owner's call).
- Any change to `eslint-plugin-boundaries` itself.
- `withTypescript` or `withVue` writing `import/resolver`. The owner dropped this after the idea
  review (see Alternatives considered).
- Aliased imports of `.vue` files. The resolver object the boundaries block writes lists no `.vue`
  extension, so those stay unresolved. This is a known limit (the session's call): DOC-1 documents
  it, the Risks section says what it costs, and TST-9 makes sure the change does not make `.vue`
  imports worse than they are today.
- A way to turn the resolver off. A project whose aliases live in a file the default does not find
  names it with `tsconfigPath`.
- A note under `docs/migrations/`. The package has no outside users to migrate (the session's call).

**Anti-goals,** failures even if it technically works:

- A lint that still passes on a forbidden import because the resolver quietly resolved nothing. That
  is the bug this work removes, so no path through the change may bring it back.
- The tsconfig path rule copied into each factory, where the copies can drift apart.
- A change to what `withWorkspace` emits for a config that works today.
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
  `dabay6/no-relative-parent-import`), and the order the resolver uses itself. The two file names
  and their order are written in one place that both uses share.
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
- **RES-5** `boundariesBlock` throws while the config is being built when a `tsconfigPath` was given
  and that file does not exist, and when none was given and neither default file exists. The error
  names the factory, the path or paths it looked for, and the `tsconfigPath` option as the way to name
  another file. The check is only that the file exists, not that it parses. It
  applies to all three factories, so it is the one change to `withWorkspace`'s behavior. This is the
  session's call. The reason is what the resolver does with a missing file:
  `eslint-import-resolver-typescript` 4.4.5 drops a `project` path that is not on disk and falls back,
  with no message, to a `tsconfig.json` or `jsconfig.json` in the working directory, or to none (its
  `lib/normalize-options.js`). That is the quiet failure this work removes.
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
- **TST-2** The same for `withModularity`: a module imports another module's internals through the
  alias (forbidden) and another module's public root through the alias (allowed), linted with
  `withTypescript` and `withModularity({ rootDir })` and nothing else.
- **TST-2a** The TST-2 fixture also holds a forbidden import written with a package.json `imports`
  alias (`#...`), and it reports a `boundaries/dependencies` error too, so the goal holds for both
  kinds of alias.
- **TST-3** The forbidden-import assertions of TST-1 and TST-2 are run once against the code before
  the change, and fail there because no boundaries error is reported, not because of a crash or a
  parse error. The plan records that run. It is the proof that resolving the alias is what makes the
  tests pass.
- **TST-4** A factory works without `withTypescript`, in a JavaScript project: a fixture with no
  `tsconfig.json`, whose alias is in a `jsconfig.json`, holds a JavaScript file with a forbidden
  aliased import. Linted with the boundaries block alone and no `tsconfigPath`, it reports a
  `boundaries/dependencies` error. One of the two factories is enough.
- **TST-5** For `withArchitecture` and for `withModularity`, tests show the `project` in the returned
  block for `tsconfigPath` left out, relative, and absolute, as RES-1 and RES-1a say. `withWorkspace`'s existing
  tests of the same three cases keep their assertions.
- **TST-6** For each of the three factories, tests show both throws of RES-5: a `tsconfigPath` that
  is not on disk, and a root folder with neither default file. Each message contains the path.
- **TST-7** The existing behavior tests keep their assertions unchanged:
  `architecture-behavior.test.ts`, the behavior part of `modularity.test.ts`,
  `workspace-behavior.test.ts`, `boundaries-characterization.test.ts` and
  `workspace-mechanism.test.ts`. They prove that relative imports are still checked as before. One
  setup changes: `workspace-mechanism.test.ts` appends a hand-written `import/resolver` block after
  `boundariesBlock`. That block is removed and the assertions kept, so the test exercises the
  resolver `boundariesBlock` now writes.
- **TST-8** Tests that pass a made-up root folder (`/r`, `/abs/root`) or name a tsconfig that is not
  on disk change only as far as RES-5 forces: they point at a real folder or file. What they assert
  about elements, rules and paths stays.

- **TST-9** The change loses no `.vue` coverage. A fixture linted with `withVue` and a boundary
  factory holds a forbidden relative import of a `.vue` file. The builder runs it against the code
  before the change. If it is reported there, a test keeps it reported after the change. If it is not
  reported there either, there is nothing to lose: the plan records that run and no test is kept.

### Docs

- **DOC-1** `site/guide/boundaries.md` and `site/guide/modularity.md` document `tsconfigPath`: what it
  is for, how a relative and an absolute path are read, and the default. Each page also says that
  aliased imports are checked with no resolver settings of the user's own, that a missing tsconfig is
  an error, that a `jsconfig.json` is found when there is no `tsconfig.json`, that this option and
  not `withTypescript`'s `tsconfigRootDir` decides which file the boundaries plugin resolves with,
  and that aliased imports of `.vue` files are not resolved yet.
- **DOC-2** The resolver note in `site/guide/workspace.md` says that a missing tsconfig is now an
  error. Nothing else on that page changes.
- **DOC-3** The new option has a doc comment on `WithArchitectureOptions` and `WithModularityOptions`,
  worded like the one on `WithWorkspaceOptions`. The comments in `boundariesBlock` and its options type
  describe the new behavior.

### Release

- **REL-1** The commits that change `src/` are `fix:` commits with no breaking-change marker, so
  release-please cuts a patch release (the owner's call).
- **REL-2** The pull request's description names the new `tsconfigPath` option on `withArchitecture`
  and `withModularity`, because a patch release's changelog lists no new options. It says that lint
  may now report `boundaries/dependencies` errors on aliased imports it did not check before, and
  that these are real violations. It says what
  to do with a hand-written `import/resolver` block: delete it, and if it named a tsconfig other than
  `<rootDir>/tsconfig.json`, pass that path as `tsconfigPath`. It closes issue #11.
- **REL-3** The pull request merges, and the release that follows it is cut, before the branch of
  work item `2026-11-10-go-public-npm` merges (the owner's call).
- **REL-4** Every check CI runs passes on the branch.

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
  unchecked aliased imports today, and some will be real violations. That is the fix working. REL-2
  says so where the owner will read it, and REL-3 makes sure no stranger meets it.
- **A project already has a hand-written `import/resolver` block.** Where both blocks set a key, the
  one later in the config wins. A hand-written block after the factory keeps deciding, as today. One
  before the factory loses its `project` to the factory's, which matters only when it named a
  different tsconfig; if `<rootDir>/tsconfig.json` is missing as well, the config throws (RES-5).
  Either way the fix is the one REL-2 gives: move the path to `tsconfigPath` and delete the block. No
  test pins this, because no supported setup needs the hand-written block any more.
- **A project has neither `tsconfig.json` nor `jsconfig.json` at `rootDir`.** Its config now throws
  (RES-5). When its config file is elsewhere, the error names the option that fixes it. When it has
  no such file at all, it has to add one: there is no way to turn the resolver off (a non-goal). That
  breaks one setup that works today, a JavaScript project with only relative imports, which the
  plugin checks without a resolver. Accepted as the session's call: every example in the guide pairs
  a boundary factory with a TypeScript preset, which already needs a `tsconfig.json`, and an error is
  the only outcome that cannot hide an unchecked import.
- **`withTypescript`'s `tsconfigRootDir` and the factory's `rootDir` can name different folders,** so
  the two plugins can resolve with different tsconfigs. This is already true of `withWorkspace`.
  DOC-1 says which option decides for boundaries.
- **The existing relative-import tests could change behavior** once the TypeScript resolver handles
  every import in those fixtures. TST-7 holds them fixed.
- **Each distinct resolver setting loads the tsconfig once more per lint run.** With `withTypescript`
  that is two loads of the same file. Accepted: the cost is small and `withWorkspace` already pays it.
- **Vue projects stay partly unchecked.** In a Vue app the component and feature layers are `.vue`
  files, so their aliased imports are among the ones the factories exist to check, and they stay
  unresolved (a non-goal). The fix for it would add an `extensions` list to the shared resolver
  object, as `withVue` does for the other plugin (src/vue.ts), which changes what `withWorkspace`
  emits. It is left for a later item. The change must not make things worse in the meantime: the
  resolver's default extensions have no `.vue`, and whether a relative `.vue` import still resolves
  once this resolver handles it has not been checked. TST-9 is the check; if it shows a loss, the
  builder stops and raises it.
- **Three things are assumed, not checked,** because nothing was run while this spec was written:
  that the resolver resolves aliases from a `jsconfig.json` named as `project` (TST-4; its source
  takes any existing file as the config file), that it resolves a
  package.json `imports` alias (TST-2a; src/typescript.ts records one case where it does not, for
  workspace packages under TypeScript 6), and the `.vue` point above (TST-9). Each has its test. If
  one fails for a reason the builder cannot fix inside this spec, the builder stops and raises it
  with the owner, and does not weaken or drop the test.

## Left to the builder

- The fixtures for TST-1, TST-2, TST-4 and TST-9: new folders, or the existing `arch-app`, `mod-pkg`
  and `alias-js` fixtures extended, as long as TST-7 holds.
- Where each test goes: the path rule and the missing-file error can be tested once against
  `boundariesBlock` plus a pass-through test per factory, or per factory.
- The wording of the RES-5 error, within what RES-5 says it names.
- How `boundariesBlock` learns the factory's name for the error (its `name` option already carries
  `dabay6/architecture` and the like).
- The layout of the new text on the guide pages: an options table, a note, or both.
