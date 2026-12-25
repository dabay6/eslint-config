# Support running this config with bun lint

<!-- cspell:words bunfig oxlint sqlte tset -->

**Status:** draft.

**Work item:** `2026-12-23-support-bun-lint`, on the branch `feat/support-bun-lint`. It answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, not by the owner.
- **`bun lint`:** the linter built into Bun, a JavaScript runtime, since version 1.5 (December 2026). It reads a
  project's existing `eslint.config.js`. It runs ESLint's core rules and typescript-eslint's *natively*, meaning Bun's
  own built-in version of the rule, and loads other plugins and runs them as JavaScript. It hands files it can't parse,
  such as `.vue` and `.html`, to the `eslint` package installed in the project, within the same run.
- **ESLint:** the `eslint` command running on Node, as every consumer runs it today.
- **A consumer:** a repository that lints with this package.
- **A factory:** one of this package's `with*` functions, such as `withTypescript`, which return a flat config.
- **A preset:** one of the ready-made configs under `dabay6.configs`, such as `dabay6.configs.typescript`. It is a
  factory's result with default options, and takes none itself.
- **The trial:** the measurements and comparisons of 2026-12-22 and 2026-12-24 that the Intent reports.
- **The Biome clash check:** the existing test that Biome and this package don't undo each other's fixes
  (`docs/specs/2026-12-11-biome-eslint-clash-check-design.md`).
- **A type-aware rule:** a rule that needs TypeScript's types, such as `@typescript-eslint/no-floating-promises`.
- **A finding:** one problem a linter reports.
- **The monorepo:** another of the owner's repositories, a private TypeScript monorepo that lints with this package. The
  work item's record, which is kept outside this repository, names it.

## Intent

Linting is too slow every time it runs, in the owner's words, and most of all in the monorepo, where it also runs on
the code of every implementation plan before the plan can be approved. Using fewer rules is not an option (owner).

Measurements on 2026-12-22 showed why tuning this package can't fix it. Linting one file of the monorepo's largest
package took 5.4 s, of which running the rules was about 0.6 s. Nearly all the rest is setup: loading the plugins, and
TypeScript loading the whole project. `bun lint` replaces that TypeScript step with its own type checker. On the same
package, with this package at 7.2.0 and Bun 1.5.0 on Linux:

| Run | ESLint | `bun lint` |
|---|---|---|
| One file | 5.1 to 5.6 s | 2.0 s |
| 10 files, `--fix` and then a report | 21.6 s | 5.1 s |
| The whole package, 3,483 files | 93.6 s | 11.2 s |

It also agreed with ESLint. On 149 files damaged on purpose it reported every one of ESLint's 1,895 findings, and
`--fix` left the same files. On 2026-12-24, with this package at 9.7.0, small samples of bad code for React, Vue, HTML
and architecture boundaries, and 60 damaged files of this repository, also gave the same findings.

The trial did not cover Tailwind, Zod's rules on 9.7.0, Preact, Ink, workspace boundaries, Windows or macOS.

One thing went wrong: on Bun, `import-x/no-unresolved` reports some of Node's built-in modules, such as `node:sqlite`,
as unresolved. The cause is a fixed list of module names in `is-bun-module`, a package that the TypeScript import
resolver (`eslint-import-resolver-typescript`) uses. The reverse happens on Node, where Bun's own modules, such as
`bun:test`, are reported.

So a consumer can nearly switch today, but nothing here fixes those errors, says how to switch, or notices when the two
linters stop agreeing. The monorepo is moving from Node to Bun, and its approved spec leaves lint until this package
supports `bun lint`.

What this spec relies on about Bun 1.5.0 was seen in the trial or is in Bun's documentation:

- Seen: when it can't run a rule, it lints the rest, names the rule, exits with code 2, and `--fix` keeps that rule's
  `eslint-disable` comments. `--allow-unsupported` turns that into a warning and exits with 0.
- Seen: one hand-written rule, which read type information without typescript-eslint's helper, made Bun stop with an
  error naming the rule. Nothing was linted, and `--fix` changed nothing. No rule this package uses did that.
- Seen: plain `bun lint` runs the project's own `lint` script, once.
- Documented, in [Migrate from ESLint](https://bun.com/docs/guides/lint/migrate-from-eslint): the fixed versions of its
  built-in rules, TypeScript 7.1's behavior, and that `--cache` does nothing.
- Documented, in [ESLint plugins](https://bun.com/docs/lint/plugins): the `nativePluginRules` setting, the advice to
  keep `@typescript-eslint` native when using type-aware rules, and that `.vue` and `.html` files go to `eslint`.

## Goals, non-goals and anti-goals

**Goals:**

- A consumer can change its lint command from `eslint` to `bun lint` and keep the same config and the same rules
  (owner).
- A consumer that doesn't switch sees no change (owner).
- This repository's CI fails when the two linters disagree on its samples, before a release reaches a consumer (owner).
- Each release names the one Bun version its CI checked (owner).

**Non-goals:**

- Switching the monorepo to `bun lint`: its lint command, the lint of its implementation plans, and the lint it runs
  after each edit an AI agent makes. That is separate work in that repository, including its upgrade from 7.2.0 (owner).
- oxlint. It needs a second config, its support for ESLint plugins is in alpha, and it can't lint Vue templates or
  `.html`.
- Editors. They keep using ESLint, which is one reason it must keep working with the same config.
- A fallback of our own that runs ESLint beside `bun lint`. The owner wants ESLint to step back in where Bun doesn't
  support something and can't be made to. Bun already does that for `.vue` and `.html` files, and nothing tried needed
  more (the session's call). GUIDE-3 covers the case where that changes.
- Making this repository's own `npm run lint` use `bun lint` (the session's call).
- The crash when `withHtml()` follows another preset and an `.html` file is linted. ESLint does it too, on 9.7.0, so it
  is a separate bug. The HTML samples here avoid it (SAMPLE-3).
- macOS. The check doesn't run there, and the guide says so (the session's call).

**Anti-goals,** failures even if it technically works:

- A rule stops being checked for a consumer that switched, with nothing saying so.
- The check passes because its samples give the linters little or nothing to report.
- A Node-only consumer linting with ESLint is no longer told about a mistaken `bun:*` import.
- The guide or a release names a Bun version that CI did not run.

## Requirements

### Imports of built-in modules

- **MOD-1** When the linter runs on Bun, `import-x/no-unresolved` accepts every built-in module of Node 22, with every
  factory and preset that turns the rule on. That includes modules that exist only with the `node:` prefix: `node:sea`,
  `node:sqlite`, `node:test` and `node:test/reporters`. On Node nothing changes: the TypeScript import resolver, and the
  one built into `eslint-plugin-import-x` that `withBase` falls back to, already ask Node itself. A test compares the
  names accepted on Bun with Node 22's `builtinModules` and the four names above, which that list leaves out. Bun 1.5.0
  rejects these today: `node:inspector`, `node:inspector/promises`, `node:repl`, `node:sea`, `node:sqlite`,
  `node:test/reporters` and `node:trace_events`.
- **MOD-2** `withBase` and every factory that takes `withBase`'s options accept `bun: true`. It makes
  `import-x/no-unresolved` accept `bun` and Bun's `bun:*` modules when the linter runs on Node. A project that has
  switched still needs it if it imports them, because its editor goes on running ESLint, usually on Node. It is off by
  default, so a Node-only consumer still gets the error (the session's call: an option, as `formatter: 'biome'` is, and
  not detection). With it on, every name Node accepts is still accepted. A consumer of a preset who needs it calls the
  factory instead, and the guide says so.
- **MOD-3** A misspelled built-in, such as `node:sqlte`, is still reported by both linters. So is `bun:tset` under
  ESLint, with and without `bun: true`.
- **MOD-4** A consumer can have one more name accepted without losing anything this package already accepts: its
  built-in names, and the `#` imports that `withTypescript` tells the rule to ignore (`ignore: ['^#']`). The guide shows
  how, with an example that is tested. It is needed for a built-in module added after Node 22, which ESLint on a newer
  Node accepts and `bun lint` doesn't.

### The samples

- **SAMPLE-1** The check has samples of code that is wrong on purpose, one set for each of: `withBase` (JavaScript
  files), `withTypescript`, `withReact`, `withPreact`, `withInk`, `withVue`, `withHtml`, `withZod`, `withTailwind`,
  `withArchitecture`, `withModularity` and `withWorkspace`. A factory that is used on top of another is sampled on top
  of it, as the guide shows, except as SAMPLE-3 says.
- **SAMPLE-2** Each set is a project a consumer could have: its own `tsconfig.json` where the factory reads one, and its
  own ESLint config file that imports the built package. `bun lint` needs a config file, so the samples of the Biome
  clash check, which have none and are nearly correct code, are not reused as they are (the session's call). The
  projects under `__tests__/fixtures/` that break rules on purpose (`arch-app`, `vue-arch`, `ink-app`, `preact-app`,
  `mod-pkg` and `workspace`) are the starting point for their sets.
- **SAMPLE-3** The HTML set lints an `.html` file with `withHtml` alone, and HTML in template literals with `withHtml`
  after `withTypescript`.
- **SAMPLE-4** ESLint reports enough in every set to make agreement mean something, and the check fails when it doesn't:
  - In the `withBase`, `withTypescript` and `withVue` sets, at least one finding from every plugin whose rules the set's
    config turns on, ESLint's core rules counting as one plugin.
  - In each other set, at least one finding from every plugin that `withTypescript` doesn't have, and from three
    different rules that the set's own factory turns on, or from all of them when it turns on fewer.
  - A plugin that can't be covered is listed in the check with the reason.
- **SAMPLE-5** The `withBase` and `withTypescript` sets import MOD-1's modules, MOD-2's modules and MOD-3's misspelled
  `node:sqlte`, because the two resolve imports differently. Both turn `bun: true` on, so the linters should agree. The
  `withTypescript` set also includes at least ten different type-aware rules that ESLint reports, an `eslint-disable`
  comment that hides a finding, and one that hides nothing.
- **SAMPLE-5a** The `withReact` set uses `formatter: 'biome'`, as a project that lints beside Biome does. The others use
  the default.
- **SAMPLE-6** Without `bun: true`, the linters differ on `bun:*` imports by design: ESLint on Node reports them and
  `bun lint` accepts them. That isn't a known difference (CHECK-6). A separate test covers ESLint's side, and MOD-3's
  `bun:tset`.
- **SAMPLE-7** Packages the samples import but this repository doesn't install, such as `react`, are not added. A set
  declares the types it needs itself, as `__tests__/fixtures/biome-clash-react/src/typings/` does (the session's call).

### The check

- **CHECK-1** One npm script runs both linters over every set and compares them. It uses the Bun version pinned in this
  repository's `devDependencies` (the `bun` npm package, at an exact version). It checks the built package, and stops
  with a message when `dist` is missing or older than `src`.
- **CHECK-2** The two agree on a set when they report the same findings: the same file, line, column, rule and severity,
  the same number of times. Messages aren't compared, since a rule's wording can differ between the two (the session's
  call).
- **CHECK-3** They must also agree on fixes: after each linter's `--fix` on its own copy of a set, the files are the
  same.
- **CHECK-4** It fails when either linter stops with an error, or when Bun says it skipped a rule or a file, even if the
  findings match.
- **CHECK-5** A failure names the set, the file and the rule, and which linter reported it, or shows the difference
  between the fixed files.
- **CHECK-6** A difference that this work can't remove is written in the check as a known difference, with its reason.
  It matches exactly one difference, and the check fails when that difference no longer happens, so the entry can't go
  stale. None is known today, so this part of the check is built only if this work finds one. Each known difference also
  appears in the guide.
- **CHECK-7** The check changes no file that git tracks.
- **CHECK-8** CI runs it on Linux and on Windows for every pull request, and the `ci` job requires both. Windows is
  included because the owner works on it too (the session's call).

### When a rule disagrees

- **DIFF-1** A disagreement found during this work, or later when a newer Bun is tried, is settled by the first of these
  that works (the session's call): change this package's config so both agree; have Bun run the installed plugin in
  place of its own version of it; record it as a known difference (CHECK-6). Having Bun run the installed plugin is not
  used for `@typescript-eslint`, because Bun gives rules run that way too little type information.
- **DIFF-1a** That second step is a setting in the consumer's own `bunfig.toml` (`nativePluginRules`), which this
  package can't set. So when it is used, the affected sample sets carry the same `bunfig.toml`, and the guide's steps
  for switching include it. The guide has no such step unless one is needed.
- **DIFF-2** A disagreement in which `bun lint` misses something ESLint reports is recorded as a known difference only
  with the owner's agreement.

- **DIFF-3** If `bun lint` doesn't work at all with one of the factories, or on Windows, the owner decides whether this
  work ships without it. If it does, the guide names what isn't supported, and the check has no set for it or doesn't
  run there.

### The Bun version

- **VER-1** The one Bun version a release was checked with is the exact `bun` version in its `devDependencies`, which
  the published package carries, so every release goes on naming its own. The guide shows how to read it for the
  installed release (`npm view @dabay6/eslint-config@<version> devDependencies.bun`).
- **VER-1a** The guide also names the version for the newest code on `main`, and says that it may be ahead of the latest
  release, because the documentation site is published on every push to `main`. A test fails when it differs from the
  version in `devDependencies`.
- **VER-2** The guide tells consumers to pin that exact version, and that a newer Bun can report different things until
  a release of this package names it (owner).
- **VER-3** Moving to a newer Bun is a change to `devDependencies` and the guide that merges only when the check passes.
  It is committed as a `fix` or `feat`, so that release-please makes a release with a note for it.

### The guide

- **GUIDE-1** The documentation site has a page on `bun lint`, linked with the other guide pages. It covers how to
  switch, including beside Biome (`biome check . && bun lint`), the `bun: true` option, VER-1 and VER-2.
- **GUIDE-2** It says what stays: `eslint` must remain installed, because the config loads its plugins and `.vue` and
  `.html` files go to it, and editors keep using ESLint.
- **GUIDE-3** It says what differs: plain `bun lint` runs the project's own `lint` script when it has one, and
  `--no-script` skips that. The script can itself call `bun lint`, alone or after Biome: Bun ran it once in the trial,
  and a test keeps that true. Also, `--cache` does nothing, and types are checked as TypeScript 7.1 does, whatever
  `typescript` version is installed, so a type-aware rule can differ from ESLint's.
- **GUIDE-3c** It says what to do when Bun can't run a rule, which can only be a rule the project added itself unless
  the guide lists it (GUIDE-4):
  - When Bun names a rule it skipped, run `bun lint --allow-unsupported`, then ESLint with a second config file that
    turns on only that rule and sets `reportUnusedDisableDirectives` to `'off'`. Without that setting ESLint would
    report every other rule's `eslint-disable` comments as unused, and `--fix` would delete them. The rule stays on in
    the main config, so editors still show it and `bun lint --fix` keeps its comments; a test keeps that last part true.
  - When Bun stops with an error naming a rule, keep using ESLint until the rule or Bun is fixed.
- **GUIDE-3a** It says that `bun lint` knows Node 22's built-in modules, and shows MOD-4 for newer ones.
- **GUIDE-3b** It says that a project linting only with `bun lint` isn't told about a mistaken `bun:*` import, and that
  where the two linters differ on a rule, either one's `--fix` can delete an `eslint-disable` comment the other needs.
- **GUIDE-4** It says where the check runs (Linux and Windows), and links the known differences, if any.

### Proof on a real project

- **PROOF-1** Before this is released, `bun lint` and ESLint are both run over every package of the monorepo, twice: as
  it is, and with at least 300 files, spread over its packages, damaged on purpose. Its code is clean, so the first run
  alone could only show false findings. Both times they agree as CHECK-2 and, on the damaged files, CHECK-3 define, or
  each difference is settled by DIFF-1. Findings that both report because of the upgrade from 7.2.0 don't count against
  it (the session's call).
- **PROOF-2** The AI session that builds this work does this on the owner's machine, which has a checkout of the
  monorepo. It works on a scratch copy, installs this branch's packed build there, and changes nothing in the checkout.
- **PROOF-3** The result goes in the work item's report folder and the owner sees it before accepting the finished work:
  the commit, the commands, the count of findings, each difference and how it was settled, and the times. No speed is
  required, because the time depends on the project and the machine (the session's call). Nothing committed here names
  the monorepo or quotes its code.

## Alternatives considered

- **Tune plain ESLint.** Measured on this repository (210 files, about 9.7 s). Resolver settings, turning off the
  formatting rules Biome owns, Node's compile cache and a larger garbage-collection setting gained nothing beyond the
  noise, and `--concurrency auto` was slower. Rejected as the answer: none touches the setup cost.
- **ESLint's cache.** An unchanged second run took 1.6 s. Rejected as the answer: it judges each file alone, so it
  misses an error caused by a type changed in another file, and plans lint files that have just changed. A consumer can
  still use it with ESLint.
- **oxlint.** Rejected for the reasons in the non-goals.
- **Wait for typescript-eslint to support TypeScript 7.** Its newest version, 8.77.0, accepts TypeScript below 6.1 only,
  with no date for more. Nothing here gets in the way of it later.
- **Ship a `bun lint` config of its own,** in `bunfig.toml`. More rules would run natively, and so faster. Rejected: a
  second list of rules to keep the same as the first, and editors would still need the ESLint one.
- **Accept Bun's modules for everyone.** Simpler than MOD-2. Rejected: it hides a real mistake in a Node-only project.
- **Detect Bun, from `@types/bun` or a lockfile,** in place of MOD-2's option. Rejected: a config that changes with what
  is installed is harder to test and to explain.
- **Pass `bun: true` on to the TypeScript import resolver,** which has an option of that name. Rejected: the option
  swaps Node's own list of modules for the fixed one that causes MOD-1's errors, so `node:sqlite` would then be reported
  on Node too. It also does nothing for `withBase`, which doesn't use that resolver.
- **Support a range of Bun versions.** Rejected: Bun's built-in rules change with its releases, so only a version that
  was checked can be vouched for.

## Risks

- **Bun 1.5 is days old.** `bun lint` stays an option, ESLint stays supported with the same config, and switching back
  is one line.
- **Bun's rules and ours drift apart.** Bun 1.5.0's match typescript-eslint 8.71 and this package installs 8.62.1. VER-1
  to VER-3 tie each release to a checked version, and an upgrade of typescript-eslint here runs the same check.
- **A consumer can't take a Bun update until it is checked here,** even for an unrelated fix. Accepted by the owner.
- **The samples miss a rule that disagrees.** They can't cover every rule. SAMPLE-4 sets the least they cover, and
  PROOF-1 adds a large real project.
- **Mixing the two linters in one project.** Each `--fix` removes `eslint-disable` comments it thinks are unused,
  because this package turns that report on. If one linter doesn't report what a comment hides, it deletes a comment the
  other needs. SAMPLE-5 covers such comments, and the guide says that this can happen (GUIDE-3b).
- **A Node-only project linting with `bun lint` isn't told about a mistaken `bun:*` import,** because the resolver
  accepts those on Bun. The guide says so. `tsc` still reports it when Bun's types aren't installed.
- **The two linters use different TypeScript versions.** Bun checks types as 7.1 does, and ESLint uses the version this
  repository installs, 5.7.2. A consumer on 6.0 is covered only by PROOF-1, since the monorepo uses 6.0.3. The guide
  says that a type-aware rule can differ for that reason (GUIDE-3).
- **A factory or platform the trial didn't cover doesn't work.** The check finds it before a release, and DIFF-3 says
  what happens then.
- **The check adds time to every pull request.** It runs as its own CI job beside the others.

## Left to the builder

- Where MOD-1's names come from on Bun and which setting carries them. `import-x/core-modules` worked in the trial.
  Bun's own `node:module` knows all of the names except `node:sea` and `node:test/reporters`.
- What MOD-4's example uses. A consumer's own `import-x/core-modules` replaces this package's list, and so does the
  rule's `ignore` option given through `overrides`, so an example has to repeat what it replaces.
- The script's name and layout, where the samples live, and how they are kept out of this repository's own lint, type
  check and spelling check.
- How much of `__tests__/biome-clash-loop.ts`, which already runs two linters and reports how they differ, is reused.
- How the check recognizes a skipped rule or file in Bun's output (CHECK-4).
- The wording of the guide page.
- What to take from the trial. The work item's report folder on the owner's machine (`yak work report-folder` prints it)
  has the report, `bun-lint-trial.md`, the sample projects in `probes/`, `trial-mutate.mjs`, which damages files, and
  `trial-compare.cjs`, which compares findings. The last ignores severity and counts duplicates once, so it is weaker
  than CHECK-2 asks.
