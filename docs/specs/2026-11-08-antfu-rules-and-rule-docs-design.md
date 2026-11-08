# Per-rule docs, import-path rules, .gitignore and typed overrides

**Status:** draft.

**Work item:** `2026-11-08-antfu-rules-and-rule-docs`. No GitHub issue.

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
- Two new rules, `no-import-dist` and `no-import-node-modules-by-path`, on in every preset.
- The project-root `.gitignore` adds to the global ignores.
- `overrides` gets autocomplete and option checking for every rule the package bundles, without
  rejecting rules from other plugins.
- Exactly one major release across the four pull requests.

**Non-goals:**

- `consistent-chaining` and `consistent-list-newline`. The owner dropped them: both of the owner's
  consumers (yakshaver and bricklog) format with Biome, which owns how chains and lists break, so the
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
- More than one major version for this work.
- Crediting antfu for anything but the two ported import rules. Everything else in this repository
  predates the owner knowing about antfu's packages, even where the docs layout follows the same
  pattern.

## Requirements

### Delivery and releases

- **STK-1** The work ships as four pull requests, in this order, each on its own branch built on the
  previous one: (1) rule docs, (2) the import-path rules, (3) `.gitignore`, (4) typed overrides. Each
  has its own plan.
- **STK-2** Each pull request merges to `main` and is released on its own by release-please. Pull
  requests 1, 3 and 4 are minor releases (`feat:` commits with no breaking-change marker). Pull
  request 2 is the only major release (`feat!:` with a `BREAKING CHANGE:` footer).
- **STK-3** Each pull request passes `npm run typecheck`, `npm test`, `npm run lint`, `npm run build`
  and `npm run check:dist` on its own, before the next one is stacked on it.

### Rule docs (pull request 1)

- **DOC-1** Each rule registered in `dabay6Plugin.rules` (src/plugin.ts) has a doc at
  `src/rules/<rule-name>.md`, next to the rule's source. The location is the session's call: it
  follows antfu's layout and keeps a rule and its doc in one folder.
- **DOC-2** Each rule doc has, in this order: a `# dabay6/<rule-name>` title; a one-paragraph summary;
  a short facts list (the presets that turn it on and the severity, whether it is autofixable or
  offers suggestions, and whether it is off in test files); a `## Rule details` section with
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
  enforces). Each rule name links to its doc, and "what it enforces" is one line.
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
- **DOC-9** The README gains a short section on viewing the resolved config with
  `npx @eslint/config-inspector`, run from the consumer's project: it shows each block by its `name`
  and which rules apply to a given file. No script or dependency is added for it.

### Import-path rules (pull request 2)

- **IMP-1** `dabay6/no-import-dist` reports an import whose specifier points into a local `dist`
  folder: `dist`, `./dist`, or a relative path with a `dist` segment such as `../dist/x`. A package
  path such as `pkg/dist/style.css` is allowed. Its behaviour matches antfu's rule at the commit it is
  ported from.
- **IMP-2** `dabay6/no-import-node-modules-by-path` reports an `import` or `require()` whose path
  contains a `/node_modules/` segment. Its behaviour matches antfu's rule at the commit it is ported
  from.
- **IMP-3** Both rules are written in the repository's own style (a plain `Rule.RuleModule`, as the
  other rules are) rather than taken as a dependency on eslint-plugin-antfu. This is the session's
  call: our rules share one style, we control the behaviour, and there is no dependency to drift.
- **IMP-4** Both rules are registered in `dabay6Plugin` and turned on at `error` in `withBase`, so
  every preset and factory has them.
- **IMP-5** Each ported file starts with a `/*! ... */` legal comment naming eslint-plugin-antfu, its
  MIT licence, its copyright line, and the commit the rule was ported from. `npm run check:dist`
  asserts that both comments survive in the built `dist` output.
- **IMP-6** The README has a credits line that says only `no-import-dist` and
  `no-import-node-modules-by-path` are derived from eslint-plugin-antfu, and that no other rule, doc
  or feature in the package is.
- **IMP-7** Each rule has a doc under DOC-1 and DOC-2, and a test suite in `__tests__/` in the style of
  the existing rule tests (valid and invalid cases, including `require()` for IMP-2).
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
- **IGN-3** A missing `.gitignore` is skipped without an error or a warning.
- **IGN-4** Only the root `.gitignore` is read. Nested `.gitignore` files and `.git/info/exclude` are
  not.
- **IGN-5** The `.gitignore` block comes before the hard-coded ignores block, so a `!` line in the
  `.gitignore` cannot un-ignore anything the hard-coded list ignores. The hard-coded list does not
  change.
- **IGN-6** The `.gitignore` patterns match files relative to the folder that holds the `.gitignore`,
  including when `tsconfigRootDir` differs from the directory ESLint runs in.
- **IGN-7** A `gitignore: false` option on `withBase` (and so on every factory built on it) turns the
  `.gitignore` block off. The default is on. Preset users who need a file linted again append a
  global-ignores block with a `!` pattern, and the README says so.
- **IGN-8** Tests cover: a root `.gitignore` whose patterns are ignored; no `.gitignore`; a `!` line
  that tries to un-ignore `dist`; `tsconfigRootDir` different from the working directory; and
  `gitignore: false`.
- **IGN-9** The README documents the option, which file is read and which are not, and the ordering
  in IGN-5.

### Typed overrides (pull request 4)

- **TYP-1** A script generates TypeScript types for the options of every rule the package bundles:
  ESLint's core rules, every plugin a factory registers, and the `dabay6/` rules. Using
  `eslint-typegen` as a dev dependency is the session's call; it is the tool antfu uses for the same
  job.
- **TYP-2** The generated file is committed under `src/`, so `tsup` bundles it into the published
  `.d.ts`. A test or CI step regenerates it and fails when the committed file is out of date, for
  example after a dependency update.
- **TYP-3** Every `overrides` option (on `withBase` and the factories built on it, `withHtml` and
  `withZod`) is typed as the generated rule types plus a catch-all for any other rule name (the
  owner's call).
- **TYP-4** With TYP-3: a known rule name autocompletes; a known rule given options of the wrong shape
  is a type error; a rule name the package does not bundle is accepted. Type tests check all three.
  The owner accepted the cost that a mistyped rule name isn't caught by the types (ESLint still
  rejects it when the config loads).
- **TYP-5** No runtime behaviour changes, and the README's `overrides` section says what the types
  check and what they don't.

## Alternatives considered

- **Separate work items for each piece.** Rejected by the owner: one spec, several plans, stacked pull
  requests, so each piece still releases on its own.
- **Holding release-please's release pull request to batch the rule changes into one major.**
  Rejected by the owner: it gives up releasing each piece on its own. Only pull request 2 is breaking
  now that the newline rules are dropped.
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
- **The migration in pull request 2 lands lint errors on consumers.** It is the one major release,
  and its migration note (IMP-8) says how to turn each rule off. Both rules report mistakes that
  rarely appear in working code, so few files should be affected.
- **The ported rules' attribution is lost in the bundle.** `tsup` keeps `/*! */` legal comments (an
  esbuild default), and IMP-5 makes `check:dist` assert it.
- **`.gitignore` hides a file a project wants linted,** for example a generated file it checks in CI.
  `gitignore: false` and the `!` pattern (IGN-7) are the escape hatches. A project that lints an
  ignored file by name gets ESLint's "file ignored" warning, which `--max-warnings 0` turns into a
  failure. This is why IGN-9 documents the behaviour, and why the release notes for pull request 3
  name it.
- **`.gitignore` patterns anchored at the wrong folder** when `tsconfigRootDir` is not where ESLint
  runs, so they match too much or nothing. IGN-6 makes it a requirement and IGN-8 tests it.
- **Generated types go stale after a dependency bump,** so autocomplete misses new options. TYP-2's
  freshness check fails until the types are regenerated.
- **The generated types slow down consumers' type checking.** antfu ships the same kind of file
  without complaints. The plan for pull request 4 measures the size of the generated file and raises
  it if it is far larger than antfu's.
- **Stacked pull requests conflict after review changes to an earlier one.** Each later branch is
  rebased onto the merged result before it is reviewed, and STK-3 is rerun.

## Left to the builder

- The branch names for each stacked pull request.
- The exact wording of each rule doc, within DOC-2's structure, and the code examples.
- How DOC-7 attaches the URL (copying each rule's `meta` or setting it in place), as long as the
  plugin object stays the one shared object the `/plugin` export and the presets hand out.
- The antfu commit each import rule is ported from, recorded in its legal comment (IMP-5).
- The name and place of the typegen script, the generated file's name, and whether the freshness
  check (TYP-2) is a test or a CI step.
- How the type tests (TYP-4) are written: a `tsc` fixture, or Vitest's type assertions.
- Where the README's credits line (IMP-6) and the config-inspector section (DOC-9) sit.
