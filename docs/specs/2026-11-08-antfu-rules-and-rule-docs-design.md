# Per-rule docs, import-path rules, .gitignore and typed overrides

**Status:** draft.

**Work item:** `2026-11-08-antfu-rules-and-rule-docs`. No GitHub issue.

**Terms used here:**

- **The session's call:** a choice made by the AI session that wrote this spec, rather than by the
  owner. The owner checks these when approving the spec.
- **The import-shape rules:** `no-relative-parent-import` and `prefer-relative-import`, the two
  rules the `importPaths` option scopes (README, "`importPaths`").
- **the owner's other projects:** the owner's two other projects that use this config.
- **The `withBase` presets:** the presets and factories built on `withBase`: the `base`,
  `typescript`, `react`, `ink` and `preact` presets (each with its `withX` factory), and the `withVue`
  factory, which has no preset. The spec writes them `base`, `typescript`, `react`, `ink`, `preact`
  and `vue`. The others (`html`, `tailwind`, `zod`, and the boundary
  factories `withArchitecture`, `withModularity` and `withWorkspace`) are add-ons a consumer appends
  to one of these. They don't call `withBase`. The appended blocks (`biomeCompat`, `disableUnsafe`,
  `relaxTests`) only turn existing rules off, so they don't affect where the new rules apply.

## Intent

The owner looked at Anthony Fu's two ESLint packages,
[eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) and
[antfu/eslint-config](https://github.com/antfu/eslint-config), for ideas worth taking. This spec covers
the four that survived the brainstorm.

What exists today:

- The 22 `dabay6/` rules set only `meta.docs.description`. A user who sees a `dabay6/` error in their
  editor has nowhere to click through to. All long-form rule docs sit in one README: the "Custom
  rules" table, "Test-file exemptions" and "Rule notes" (README.md, from the "## Custom rules" heading
  to "### Enforced stock rules", about 220 lines).
- Nothing stops a file importing from a local build folder (`../dist/x`) or reaching into
  `node_modules` by path (`../../node_modules/pkg/x`). `import-x/no-relative-packages`
  (src/base.ts, the `importXConfigs` block) covers only part of the second case.
- The global ignore list is hard-coded in `withBase` (src/base.ts, the `enterprise/ignores` block). It
  drifts from each project's own `.gitignore`, so generated or local folders a project already
  ignores still get linted unless the project adds them again.
- The factories' `overrides` option is typed as `Linter.RulesRecord`, so a rule name or rule option
  gets no autocomplete and no type check.

Why now: per-rule docs make the rules usable by people who weren't there when they were written, and
each of the other three pieces is small and useful on its own. The owner wants each piece released
separately, so the work ships as four stacked pull requests from one spec, one plan per pull request.

## Goals, non-goals and anti-goals

**Goals:**

- Every `dabay6/` rule has its own Markdown doc, and its `meta.docs.url` links to that doc, so an
  editor's "show documentation" lands on it.
- The README stops holding long-form rule docs: one source of truth per rule.
- Two new rules, `no-import-dist` and `no-import-node-modules-by-path`, on in every `withBase`
  preset.
- The project-root `.gitignore` adds to the global ignores.
- `overrides` gets autocomplete and option checking for every rule the package bundles, without
  rejecting rules from other plugins.
- The new rules share one major release, rather than a major per rule.

**Non-goals:**

- `consistent-chaining` and `consistent-list-newline`. The owner dropped them: both of the owner's
  consumers (the owner's other projects) format with Biome, which owns how chains and lists break, so the
  rules would be off everywhere the owner uses them. `BIOME_OWNED_STYLISTIC_RULES` does not change.
- The other antfu ideas: the composer factory, package auto-detection, formatters, extra file types
  (jsonc, yaml, toml, markdown), `isInEditor`, plugin prefix renaming, the CLI, the command plugin,
  path-scoped disables, app/lib presets, antislop/e18e.
- A typed `ConfigNames` union, or typing anything other than `overrides`.
- Making the repository public. The doc links 404 for anyone but the owner until it is (accepted by
  the owner).
- Reading nested `.gitignore` files or `.git/info/exclude`.

**Anti-goals,** failures even if it technically works:

- Two copies of a rule's docs (README and `.md`) that can drift apart.
- A typed `overrides` that rejects a rule from a plugin this package doesn't bundle. That would break
  existing consumers in a release labelled minor.
- `.gitignore` support that un-ignores anything ignored today. A `!` line in a project's `.gitignore`
  must not bring `dist` or `coverage` back into the lint.
- A major version per new rule, for rules that could have shipped in one pull request. (Several
  majors for this work are fine; the owner objected only to that.)
- A change that can break a consumer's lint run, released as a minor.
- Crediting antfu for anything but the two ported import rules. Everything else in this repository
  predates the owner knowing about antfu's packages, even where the docs layout follows the same
  pattern.

## Requirements

### Delivery and releases

- **STK-1** The work ships as four pull requests, in this order, each on its own branch built on the
  previous one: (1) rule docs, (2) the import-path rules, (3) `.gitignore`, (4) typed overrides. Each
  has its own plan.
- **STK-2** Each pull request merges to `main` and is released on its own by release-please. Pull
  requests 1 and 4 are minor releases (`feat:` commits with no breaking-change marker). Pull
  requests 2 and 3 are major releases (`feat!:` with a `BREAKING CHANGE:` footer): pull request 2
  turns on both new rules at once, and pull request 3 turns `.gitignore` on by default, which can fail
  a consumer's lint run (IGN-10). That pull request 3 is a major is the owner's call.
- **STK-2a** Releasing each piece on its own depends on the order of merges: after a pull request
  merges, the release pull request release-please opens for it is merged before the next stacked pull
  request merges. Pull requests merge with a merge commit, as #12 did, so release-please sees each
  commit's own type. If one is squash-merged instead, the squash commit's subject keeps the `feat:`
  or `feat!:` type, and for pull requests 2 and 3 its body keeps the `BREAKING CHANGE:` footer.
- **STK-3** Each pull request passes `npm run typecheck`, `npm test`, `npm run build`,
  `npm run typecheck:dist`, `npm run lint` and `npm run check:dist`, and CI's commitlint job, on its
  own, before the next one is stacked on it. Lint runs
  after the build, because the repository lints itself with its own built `dist`
  (eslint.config.mjs). So from pull request 2 on, the repository is subject to the new rules, and
  from pull request 3 on, to its own `.gitignore`; each pull request fixes anything that this
  surfaces in the repository itself.

### Rule docs (pull request 1)

- **DOC-1** Each rule registered in `dabay6Plugin.rules` (src/plugin.ts) has a doc at
  `src/rules/<rule-name>.md`, next to the rule's source. The location is the session's call: it
  follows antfu's layout and keeps a rule and its doc in one folder.
- **DOC-2** Each rule doc has, in this order: a `# dabay6/<rule-name>` title; a one-paragraph summary;
  a short facts list (the presets that turn it on and the severity, as DOC-8b defines them, whether
  it is autofixable or offers suggestions, and whether it is off in test files); a `## Rule details` section with
  incorrect (👎) and correct (👍) code examples; and a `## Options` section that gives each option, its
  default and an example, or says the rule has none. Any long-form explanation goes after the
  examples, under its own heading.
- **DOC-3** All of the README's per-rule prose moves into the rule docs: every "Rule notes" entry and
  every option example. Nothing is cut in the move. Where a README note covers several rules, each
  rule's doc gets the part about it.
- **DOC-4** Each rule doc states its own test-file behaviour (off in test files, or still on, and for
  the import-shape rules, the `src` limit). The README's "Test-file exemptions" section keeps only
  what is not about one rule: the test globs, the stock rules turned off there, and the `.vue` note,
  with each rule named in it linked to its doc. Keeping that part in the README is the session's call:
  it has no single rule doc to live in.
- **DOC-5** The README's "Custom rules" table keeps its columns (rule, wired in, severity, what it
  enforces). Each rule name links to its doc, and "what it enforces" is the rule's
  `meta.docs.description`, word for word, so the one-liner has one source. Today several
  descriptions are thinner than the README text, and some are wrong (for example
  `require-jsdoc-internal`'s). So each description is rewritten first: it takes the README table's
  current wording, corrected where it disagrees with what the rule's source and tests show it does. Under DOC-3, nothing the
  README says today is lost. A description is one sentence of plain text, with backticks for code, no
  other Markdown and no `|` (it would break the README table); anything that needs more than that moves into the rule's doc.
- **DOC-6** Every rule's `meta.docs.url` is
  `https://github.com/dabay6/eslint-config/blob/main/src/rules/<rule-name>.md`. The links track
  `main`, not a release tag (the owner's call).
- **DOC-7** The URL is set in one place, when `dabay6Plugin` is built, from each rule's registered
  name, so rules built by a factory (src/rules/create-folder-rule.ts) get it too. Setting it once
  rather than in each rule file is the session's call. A rule that already sets its own `url` is an
  error the tests catch, so there is one way to set it.
- **DOC-8** A test fails when a registered rule has no doc file, when a doc file in `src/rules/` names
  no registered rule, when a rule's `meta.docs.url` differs from DOC-6, or when the README's "Custom
  rules" table misses a rule or links it to the wrong file.
- **DOC-8a** The presets, severity and test-file behaviour appear in both a rule's doc (DOC-2, DOC-4)
  and the README table (DOC-5), so a test checks both copies against what the factories actually
  produce (which presets turn the rule on, at what severity, and whether it is off in test files),
  and checks that the README's one-liner equals `meta.docs.description`.
- **DOC-8b** "The presets that turn a rule on" is the full list of `withBase` presets in which the
  rule is on when the factory is built with its default options in a fixture project that has no
  path alias. Every such preset is listed, inherited or not, so `no-jsx-ternary` lists `react`,
  `ink` and `preact`. Wiring that depends on something else (a path alias, a file glob, the
  `importPaths` default) is written as plain text in brackets after the list, such as "(also `base`
  when the project has a path alias)". The test doesn't check that text. The README's "Wired in"
  column and the doc's facts list both use this form, which replaces the column's current
  free-form entries.
- **DOC-8c** Each rule doc's facts list is a Markdown list with exactly these four items, in this
  order, so the DOC-8a test can read it: `- **Presets:** <preset list, then any bracketed text>`,
  `- **Severity:** error | warn`, `- **Fixable:** autofix | suggestions | autofix, suggestions | no`,
  and `- **Test files:** off | on`. "Fixable" is checked against the rule's `meta.fixable` and
  `meta.hasSuggestions`. A rule that fixes only some cases (such as `no-inline-object-type`) says
  `autofix`, and its doc's rule details say which cases.
- **DOC-8d** The test probes each rule with a source file whose name matches the rule's scope:
  `src/x.ts` by default, `src/x.tsx` for the rules scoped to `**/*.tsx` (such as `no-jsx-ternary` and
  `no-children-prop`), `src/x.props.ts` for `props-name-suffix`, and so on. The test keeps that
  mapping as a small table. "Off in test files" means the rule is off for a test file with the same
  extension under `src/__tests__/` (for `src/x.tsx`, that is `src/__tests__/x.test.tsx`) with the
  factory's default `testFiles`, while it is on for the probe file.
- **DOC-9** The README gains a short section on viewing the resolved config with
  [`@eslint/config-inspector`](https://github.com/eslint/config-inspector), ESLint's browser view of
  a flat config, run as `npx @eslint/config-inspector` from the consumer's project: it shows each block by its `name`
  and which rules apply to a given file. No script or dependency is added for it.

### Import-path rules (pull request 2)

- **IMP-0** Both rules check the same module references: `import ... from` declarations,
  `export ... from` declarations, `import()` with a string literal, `require()` with a string literal
  as its first argument, and TypeScript's `import x = require('...')`. A template literal with no
  expressions counts as a string literal. Type-only forms are checked too (`import type`,
  `export type ... from`, and `import('...')` types), since a type taken from `dist` or
  `node_modules` by path ties the code to that path just the same. A reference built at run time (a
  template literal with expressions, a variable) is not checked. Specifiers are matched with forward slashes only, as module specifiers are
  written. antfu's `no-import-dist` checks only `import` declarations and his
  `no-import-node-modules-by-path` adds only `require()`. Covering all four in both is the session's
  call: the same mistake written as a re-export or a dynamic import is the same mistake. Where this
  spec and antfu's code differ, this spec wins.
- **IMP-1** `dabay6/no-import-dist` reports a specifier that points into a local `dist` folder:
  exactly `dist`, or a specifier starting with `.` that has a `dist` path segment (`./dist`,
  `../dist/x`, `./lib/dist`). A package path such as `pkg/dist/style.css` is allowed. Absolute
  (`/abs/dist/x`) and alias (`@/dist/x`) specifiers are not reported, as in antfu's rule; that is the
  session's call, since such paths are rare and an alias may point anywhere.
- **IMP-2** `dabay6/no-import-node-modules-by-path` reports a specifier that contains
  `/node_modules/`, whether relative or absolute.
- **IMP-2a** Neither rule autofixes or offers suggestions: the right replacement (the package name,
  or the source path) can't be known from the specifier. Both stay on in test files.
- **IMP-3** Both rules are written in the repository's own style (a plain `Rule.RuleModule`, as the
  other rules are) rather than taken as a dependency on eslint-plugin-antfu. This is the session's
  call: our rules share one style, we control the behaviour, and there is no dependency to drift.
- **IMP-4** Both rules are registered in `dabay6Plugin` and turned on at `error` in `withBase`, so
  every `withBase` preset has them. The add-ons don't, since they are appended to a `withBase`
  preset. They apply to every JavaScript and TypeScript file the preset lints, not only `**/src/**`,
  as in antfu's config: a script that imports `../dist` is the same coupling to build output. A
  project with a legitimate case (a smoke test of its own build, say) turns the rule off for that
  file. That is the session's call. This repository's own case, `eslint.config.mjs` importing
  `./dist`, is already in the hard-coded ignore list.
- **IMP-5** Each ported file starts with a `/*! ... */` legal comment that names the rule it covers,
  names eslint-plugin-antfu and the commit the rule was ported from, and carries eslint-plugin-antfu's
  MIT copyright line and full permission notice. The package is `UNLICENSED` and ships only `dist`, so
  the comment is the only place the notice travels. Each comment names its own rule, so the two are
  never identical (esbuild keeps legal comments but drops exact duplicates, and moves them to the end
  of the output file). `npm run check:dist` scans every file in `dist` and asserts that both comments
  are there.
- **IMP-6** The README has a credits line that says only `no-import-dist` and
  `no-import-node-modules-by-path` are derived from eslint-plugin-antfu, and that no other rule, doc
  or feature in the package is.
- **IMP-7** Each rule has a doc under DOC-1 and DOC-2, and a test suite in `__tests__/` in the style of
  the existing rule tests: valid and invalid cases for each reference form IMP-0 lists, run-time and
  type-only.
- **IMP-8** The pull request's breaking commit carries a migration note in its `BREAKING CHANGE:`
  footer, which release-please copies into the CHANGELOG. It names both rules, says what each reports,
  says whether each autofixes, and shows how to turn each off: through `overrides` for factory users,
  and through an appended config block for preset users.

### .gitignore (pull request 3)

- **IGN-1** `withBase` reads the `.gitignore` in the project root and adds its patterns to the global
  ignores. The project root is `tsconfigRootDir`, which already defaults to `process.cwd()`.
- **IGN-2** The patterns are converted with `includeIgnoreFile` from `@eslint/compat`, added as a
  dependency pinned to an exact version, as the package's other dependencies are. The choice of
  `@eslint/compat` is the session's call.
- **IGN-3** A missing `.gitignore`, or a `tsconfigRootDir` that doesn't exist, is skipped without an
  error or a warning by the `.gitignore` code. (Factories that already need a `tsconfig.json` in
  `tsconfigRootDir`, such as `withTypescript`, keep failing as they do today when it is missing.) Any
  other failure to read the file (a permissions error, for example) throws,
  with the file's path in the message. That is the session's call: skipping silently would hide a
  broken setup.
- **IGN-4** Only the root `.gitignore` is read. Nested `.gitignore` files and `.git/info/exclude` are
  not.
- **IGN-5** The `.gitignore` block comes before the hard-coded ignores block. ESLint applies
  global-ignore blocks (blocks with only `ignores`) in order, and a `!` pattern in a later block can
  un-ignore what an earlier block ignored, but not the other way round. So with the hard-coded block
  last, a `!` line in the `.gitignore` cannot un-ignore anything the hard-coded list ignores. The
  hard-coded list keeps every pattern it has today, and gains `**/node_modules/` and `**/.git/`, which
  ESLint already ignores by default. Repeating them there, after the `.gitignore` block, stops a
  `.gitignore` `!` line from un-ignoring them; it changes nothing else. The anti-goal is about the `.gitignore` file: a consumer who
  appends their own `!dist` block after the preset is choosing to lint `dist`, and still can.
- **IGN-6** The `.gitignore` patterns match files relative to the folder that holds the `.gitignore`.
  That holds when `tsconfigRootDir` differs from the folder ESLint resolves global ignores against
  (the folder that holds the consumer's `eslint.config.*` file), whether `tsconfigRootDir` is below
  that folder or above it. The second case is the default in a monorepo: ESLint 10 finds each
  package's config from the file's own folder, while `tsconfigRootDir` defaults to the working
  directory, which may be the monorepo root. Patterns that name paths outside the config file's
  folder then match nothing there. The IGN-8 test covers both cases.
- **IGN-7** A `gitignore: false` option on `withBase` turns the `.gitignore` block off, and every
  factory built on it accepts the option and passes it down. Today `withTypescript` hands `withBase`
  only the options it names (src/typescript.ts, the `withBase({...})` call), so it must add
  `gitignore` there; `withReact`, `withInk`, `withPreact` and `withVue` already pass their options to
  `withTypescript`. The default is on. Preset users who need a file linted again append a
  global-ignores block with a `!` pattern, and the README says so.
- **IGN-8** Tests cover: a root `.gitignore` whose patterns are ignored; the same file with CRLF line
  endings; no `.gitignore`; a `!` line
  that tries to un-ignore `dist`, and one that tries to un-ignore `node_modules`; `tsconfigRootDir`
  in a subfolder of the folder that holds the config file, and in a folder above it (IGN-6); and
  `gitignore: false`, through `withBase`, `withTypescript` and `withReact`.
- **IGN-10** Pull request 3's breaking commit carries a migration note in its `BREAKING CHANGE:`
  footer. It says that files the project's root `.gitignore` lists are no longer linted. It names the
  two ways this can fail a lint run: a file named on the command line that is now ignored gets
  ESLint's "file ignored" warning, which `--max-warnings 0` makes fatal, and a folder argument whose
  files are all now ignored is a fatal "all files matched are ignored" error. And it shows the way
  out: `gitignore: false` for factory users, and an appended `!` global-ignores block for preset users.
- **IGN-9** The README documents the option, which file is read and which are not, and the ordering
  in IGN-5. It also says that a `!` pattern can't bring back a file inside a folder the `.gitignore`
  ignores as a whole folder (`build/`), and that `gitignore: false` is the way out then.

### Typed overrides (pull request 4)

- **TYP-1** A script generates TypeScript types for the options of every rule the package bundles:
  ESLint's core rules, every plugin a factory registers, and the `dabay6/` rules. Using
  [`eslint-typegen`](https://github.com/antfu/eslint-typegen) as a dev dependency is the session's
  call. It reads each rule's JSON schema and writes a `RuleOptions` interface with one optional
  property per rule, and it is the tool antfu uses for the same job.
- **TYP-2** The generated file is committed under `src/`, so `tsup` bundles it into the published
  `.d.ts`. A test or CI step regenerates it and fails when the committed file is out of date, for
  example after a dependency update. The generated file is excluded from the repository's own ESLint
  run (eslint.config.mjs lints `src/` with `configs.typescript`, whose type-file and JSDoc rules it
  would break) and from Biome (biome.json includes `src/**/*.ts`).
- **TYP-3** Every `overrides` option (on `withBase` and the factories built on it, `withHtml` and
  `withZod`) is typed as the generated rule types plus a catch-all for any other rule name (the
  owner's call).
- **TYP-4** With TYP-3: a known rule name autocompletes; a known rule given options of the wrong shape
  is a type error; a rule name the package does not bundle is accepted; and a value typed
  `Linter.RulesRecord`, such as another plugin's spread `configs.recommended.rules`, is accepted as
  it is today. Type tests check all four. The last one is what keeps the change minor: code that
  type-checks today must still type-check.
- **TYP-4a** How both can hold: TypeScript checks an object literal's known keys against the
  generated property types, which gives the wrong-shape error. A value whose type is an index
  signature (`Linter.RulesRecord`) has no known keys to check, so it should be accepted against an
  intersection of `RuleOptions` and `Linter.RulesRecord`. The plan for pull request 4 confirms this
  with the type tests before anything else. If both can't hold, accepting `Linter.RulesRecord` wins:
  the type gives up the wrong-shape check in whatever case conflicts, and the plan says which cases
  lost it.
  The owner accepted the cost that a mistyped rule name isn't caught by the types (ESLint still
  rejects it when the config loads).
- **TYP-5** No runtime behaviour changes, and the README's `overrides` section says what the types
  check and what they don't.

## Alternatives considered

- **Separate work items for each piece.** Rejected by the owner: one spec, several plans, stacked pull
  requests, so each piece still releases on its own.
- **Holding release-please's release pull request to batch the rule changes into one major.**
  Rejected by the owner: it gives up releasing each piece on its own. With the newline rules dropped,
  the rule changes are all in pull request 2 anyway.
- **Shipping `.gitignore` as a minor, on by default, or off by default as an opt-in.** Rejected by the
  owner in favour of a major, on by default. On-by-default as a minor can break consumers' lint
  runs, and opt-in means every project has to turn it on.
- **Porting `consistent-chaining` and `consistent-list-newline`, off by default.** Rejected by the
  owner: Biome owns how chains and lists break, and `consistent-list-newline` overlaps
  `@stylistic/function-call-argument-newline`, already in `BIOME_OWNED_STYLISTIC_RULES`.
- **Depending on eslint-plugin-antfu instead of porting.** Rejected (the session's call): one more
  dependency for two small rules, with its own release cadence, and a rule style unlike ours.
- **Using `no-restricted-imports` patterns instead of the two import rules.** Rejected (the session's
  call): ESLint replaces a rule's options wholesale in each config block, so a base-level
  `no-restricted-imports` block and the one `withWorkspace` sets (src/workspace.ts) would override each
  other's patterns. It also doesn't cover `require()`.
- **Keeping the README's rule notes alongside the new docs.** Rejected by the owner: two copies drift.
- **Linking docs to the release tag.** Rejected by the owner: `blob/main` is good enough for now.
- **Setting `docs.url` through a `RuleCreator`-style wrapper in each rule file, as antfu does.**
  Rejected (the session's call): it means 22 edits, and the factory-built folder rules need a
  separate path. Setting it once in src/plugin.ts covers them all.
- **Replacing the hard-coded ignores with `.gitignore`.** Rejected by the owner: it would un-ignore
  folders some projects don't list in `.gitignore`, which is a breaking change.
- **`eslint-config-flat-gitignore` (what antfu uses).** Rejected (the session's call): it also reads
  nested files, more than IGN-4 wants. `@eslint/compat` is maintained by the ESLint team.
- **Typing `overrides` with only the generated rule types.** Rejected by the owner: it breaks
  consumers who override rules from plugins this package doesn't bundle.

## Risks

- **Doc links 404 for everyone but the owner** while the repository is private. Accepted by the owner;
  the links start working when it goes public, with no code change.
- **`blob/main` docs describe a newer version than the one installed.** Accepted by the owner. Rule
  docs say "new in vX" where behaviour changed, as the README's notes do today.
- **A doc goes missing or a rule is renamed without its doc.** DOC-8's test fails the build.
- **The migration in pull request 2 lands lint errors on consumers.** It is a major release, and
  its migration note (IMP-8) says how to turn each rule off. Both rules report mistakes that
  rarely appear in working code, so few files should be affected.
- **The ported rules' attribution is lost in the bundle.** `tsup` keeps `/*! */` legal comments (an
  esbuild default), and IMP-5 makes `check:dist` assert it.
- **`.gitignore` hides a file a project wants linted,** for example a generated file it checks in CI.
  `gitignore: false` and the `!` pattern (IGN-7) are the escape hatches. A project that lints an
  ignored file by name gets ESLint's "file ignored" warning, which `--max-warnings 0` turns into a
  failure. This is why pull request 3 is a major release, why its migration note names both failure
  modes (IGN-10), and why IGN-9 documents the behaviour.
- **`.gitignore` patterns anchored at the wrong folder** when `tsconfigRootDir` is not the folder
  that holds the config file (above it in a monorepo, or below it), so they match too much or
  nothing. IGN-6 makes it a requirement and IGN-8 tests it.
- **Generated types go stale after a dependency bump,** so autocomplete misses new options. TYP-2's
  freshness check fails until the types are regenerated.
- **The generated types slow down consumers' type checking.** antfu ships the same kind of file
  without complaints. The plan for pull request 4 measures the check time of `npm run typecheck:dist`
  (with `tsc --extendedDiagnostics`) before and after, and raises it with the owner if the time grows
  by more than half.
- **Stacked pull requests conflict after review changes to an earlier one.** Each later branch is
  rebased onto the merged result before it is reviewed, and STK-3 is rerun.

## Left to the builder

- The branch names for each stacked pull request.
- How IGN-6 anchors the patterns: `includeIgnoreFile`'s own conversion, or ESLint 10's `basePath` on
  the config block. If `basePath` alone meets IGN-1 to IGN-6, the builder may drop `@eslint/compat`
  (IGN-2) and say so in the plan.
- The exact wording of each rule doc, within DOC-2's structure, and the code examples.
- How DOC-7 attaches the URL (copying each rule's `meta` or setting it in place), as long as the
  plugin object stays the one shared object the `/plugin` export and the presets hand out.
- The antfu commit each import rule is ported from, recorded in its legal comment (IMP-5).
- The name and place of the typegen script, the generated file's name, and whether the freshness
  check (TYP-2) is a test or a CI step.
- How the type tests (TYP-4) are written: a `tsc` fixture, or Vitest's type assertions.
- Where the README's credits line (IMP-6) and the config-inspector section (DOC-9) sit.

## Amendments

### 2026-11-09: Read .gitignore with ESLint's own includeIgnoreFile

`includeIgnoreFile` in `@eslint/compat` 2.x is deprecated in favour of the one in
`@eslint/config-helpers`, which ESLint re-exports as `eslint/config`. This repository lints itself with
`@typescript-eslint/no-deprecated`, which rejects the deprecated call. The replacement takes
`gitignoreResolution: true`, which sets the block's `basePath` to the folder that holds the ignore file,
so it also meets IGN-6. `eslint/config` exports it from ESLint 10.4 (config-helpers 0.6.0); ESLint 10.0
to 10.3 don't have it. The owner chose to raise the ESLint floor rather than depend on a deprecated
function or copy ESLint's conversion code. Pull request 3 is a major release already, so the higher
floor ships in the same breaking release.

- **IGN-11** Replaces `IGN-2`. `withBase` converts the root `.gitignore` with `includeIgnoreFile` from
  `eslint/config`, called with `gitignoreResolution: true`, so its patterns are anchored at the folder
  that holds the file (IGN-6). No dependency is added for it.
- **IGN-12** The `eslint` peer dependency becomes `>=10.4 <11`, and the README's requirements note says
  so. Pull request 3's `BREAKING CHANGE:` footer (IGN-10) also says that ESLint 10.4 is now the minimum.
