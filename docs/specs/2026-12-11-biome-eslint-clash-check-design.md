# A check that Biome and eslint-config don't clash

**Status:** draft.

**Work item:** `2026-11-10-biome-eslint-agreement`, on the branch `feat/biome-eslint-agreement`. It
answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, not by the owner.
- **biome-config:** `@dabay6/biome-config`, the owner's shared Biome config, published from its own
  repository. This repository installs it as a devDependency (1.3.0, with `@biomejs/biome` 2.5.4).
  Its presets are `base`, `node`, `react` and `vue`, each one built JSON file (`dist/<name>.json`)
  that needs nothing else to load.
- **A factory:** one of eslint-config's `with*` functions, such as `withTypescript`, which return a
  flat config. The site's guide calls them factories; this spec keeps "preset" for biome-config's.
- **A pairing:** one factory, called with `formatter: 'biome'`, together with the biome-config preset
  a project of that kind would use with it.
- **A queued item:** a work item the owner opened for later, named by its id
  (`<date>-<slug>`). It isn't started and has no branch yet.
- **The ESLint-only add-on:** the queued item `2026-12-12-eslint-only-add-on`, a block that turns
  back on, for projects without Biome, the ESLint rules this package leaves off because Biome covers
  them (marked `// migrated to biome` in `src/base.ts` and `src/typescript.ts`).
- **The fix loop:** running Biome's fixes (`biome check --write`: format, safe lint fixes, and assist
  actions, Biome's name for code changes that aren't lint fixes, such as sorting imports) and then ESLint's autofix (`eslint --fix`) on the same code, repeatedly, the way a project's
  `lint:fix` script does (`biome check . --write && eslint . --fix`).
- **Settled:** a full round of the fix loop leaves the code unchanged.
- **A clash:** the two configs disagreeing on the same code, in one of the three ways CLASH-1 to
  CLASH-3 define.
- **A recorded clash:** a clash the check found and this work kept, written down as an ordinary test
  that asserts the clash exactly as it is: its pairing, file, kind and rules. It passes while the
  clash is there unchanged, and fails when the clash goes away or changes, so it can't go stale.

## Intent

Most of the owner's projects lint with both tools: Biome formats and lints, then ESLint lints with
eslint-config. When the two configs disagree, each tool's fix undoes the other's, or one fails on code
the other just wrote, and `lint` never goes green. The owner hit this while an AI agent wrote code in
their projects: first over import sorting (since settled, because biome-config turns Biome's import
sorting off and ESLint sorts), then over a clash the owner can't recall.

Today nothing tests the two configs together. `formatter: 'biome'` (`src/biome-compat.ts`) turns off
the 14 `@stylistic/*` rules Biome's formatter owns, and that list was checked by hand against
eslint-config-prettier's. `__tests__/biome-compat.test.ts` checks the list, not the behavior.

Both packages are public now, so a clash would reach other people's projects. The owner chose a check
that catches clashes in general, including ones nobody remembers or has found yet, ahead of fixing the
known ones (owner).

What a session found on 2026-12-10, called "the 2026-12-10 recon" below, by messing up the formatting
of throwaway copies of two of the owner's projects (named only on the work item's record) and running
the fix loop over them (eslint-config 9.6.0, biome-config 1.3.0, Biome 2.5.4):

- **A TypeScript monorepo** (`formatter: 'biome'`): settled in one round with no clash. With
  `formatter: 'biome'` removed, three of its packages reported 351 errors from `@stylistic/quotes`,
  `@stylistic/indent` and `@stylistic/max-len`. This is the likely forgotten clash. A comment in
  another project's ESLint config describes it: without the setting, "neither run ever goes green".
- **A Vue web app** (also `formatter: 'biome'`): Biome re-wrapped code so that an
  `// eslint-disable-next-line id-length` comment no longer sat above the line it was for. `eslint --fix` deleted the comment as
  unused, because `reportUnusedDisableDirectives` is on (`src/base.ts`), and the `id-length` error it
  had hidden appeared. The whitespace left where the comment was then failed the next `biome check`.
- **JSX** (one small file, through `withReact`, `withPreact` and `withInk`): no clash.
- **Doubled reports**, not clashes and not in this work: a file of bad code drew the same complaint
  from both tools in four places:
  `prefer-const` and `useConst`, `@typescript-eslint/prefer-enum-initializers` and
  `useEnumInitializers`, `@typescript-eslint/prefer-optional-chain` and `useOptionalChain`, and
  `@typescript-eslint/no-empty-object-type` and `noBannedTypes`.

What Biome formats was checked on 2026-12-11 with Biome 2.5.4 and 2.6.10, which behaved the same.
With biome-config's presets it formats JavaScript, TypeScript, JSX, JSON, CSS and GraphQL, and only the
`<script>` block of a `.vue` file. It skips `.html` files, leaves Vue templates alone, and doesn't
handle Markdown or YAML. Its HTML formatter is experimental and off by default.

## Goals, non-goals and anti-goals

**Goals:**

- `npm test` fails when eslint-config and biome-config clash on the code each pairing covers.
- A failure says which pairing, which sample file, which kind of clash, and what changed or what was
  reported, so the maintainer can see the clash without running anything else.
- Every clash the check finds is fixed in this work, or kept as a recorded clash with its reason.

**Non-goals:**

- HTML files and Vue templates. Biome leaves them alone unless its experimental HTML formatter is on.
  Whether biome-config turns it on, and what eslint-config then turns off, is the queued item
  `2026-12-12-biome-html-formatting` (owner).
- Zod, Preact and Ink pairings. `withZod` adds no formatting rules; Preact and Ink share their JSX
  rules with React (`src/jsx-rules.ts`), and biome-config has no preset for them (owner).
- Making `formatter: 'biome'` the default. It waits for the ESLint-only add-on, queued as
  `2026-12-12-eslint-only-add-on`, so a project without Biome keeps its formatting checks (owner).
- Running the check over real projects. It starts with sample files (owner); real projects come later.
- Keeping Biome and biome-config up to date in this repository. That is the queued item
  `2026-12-10-renovate-dependency-updates`. The check vouches for the versions this repository installs,
  and no others.
- The four doubled reports. Which tool owns each goes to the ESLint-only add-on item (the session's
  call, raised with the owner).
- Prettier.
- Biome failing with "nested root configuration" when run from the main checkout while worktrees
  with their own `biome.json` sit under `.worktrees/`. It is a Biome setup problem, not a clash.
- A project that also uses biome-config's `biome-only` add-on, added to biome-config after the 1.3.0
  this repository installs. That add-on is for projects without ESLint (the session's call).

**Anti-goals,** failures even if it technically works:

- The check writes to the committed sample files, or to anything else git tracks.
- A clash that goes away or changes leaves its recorded clash in place, passing.
- A clash shows up as a test timeout, with nothing saying what clashed.
- The check passes because its sample files never give Biome or ESLint anything to change.

## Requirements

### Pairings and sample files

- **PAIR-1** The check runs three pairings: `withTypescript` with biome-config's `node` preset on
  `.ts` files; `withReact` with the `react` preset on `.tsx` files; and `withVue` with the `vue` preset
  on `.vue` and `.ts` files. Each factory is called with `formatter: 'biome'` and `tsconfigRootDir` set
  to its sample folder (PAIR-2), and otherwise its defaults. The `node` preset is the one the owner's TypeScript projects use (the session's call).
- **PAIR-2** Each pairing has its own folder of sample files under `__tests__/fixtures/`, with a
  `tsconfig.json` that includes them, because the factories lint with type information. No sample
  folder holds a `biome.json`. The sample files are the `.ts`, `.tsx` and `.vue` files; the
  `tsconfig.json` isn't one.
- **PAIR-3** The sample files are written badly formatted on purpose, so the fix loop has work to do:
  lines longer than 120 characters, wrong quotes and indentation, missing and extra blank lines, and
  in the React set, JSX elements with several attributes and unsorted props. Once fixed, they carry
  no other problem: nothing either tool reports and can't fix, except behind a suppression comment.
- **PAIR-4** The TypeScript and Vue sets each include the case the 2026-12-10 recon found: an
  `// eslint-disable-next-line` comment above code that Biome will re-wrap.
- **PAIR-4a** That case is expected to end as a recorded clash, caused by neither config (the
  session's call). Turning `reportUnusedDisableDirectives` off under `formatter: 'biome'` would keep
  the comment but not remove the clash: once Biome moves the code, the comment no longer covers it,
  so the error it hid appears either way. KNOWN-3's entry for it tells projects to suppress around
  the statement instead (`/* eslint-disable <rule> */` before it, `/* eslint-enable <rule> */` after),
  which still covers the code however Biome wraps it. If the check shows that form clashes too, that
  goes in the entry instead.
- **PAIR-5** Each pairing has a test that the sample files give both tools work: Biome's first pass
  changes every sample file, and ESLint's first pass changes at least one.

### The fix loop

- **LOOP-1** ESLint works in memory: it fixes and reports on each file's text through its Node API
  (`ESLint` with `fix: true`, `lintText` given the sample's own path, so the sample folder's
  `tsconfig.json` applies). Its config is only the pairing's factory, imported from `src/` as the
  other behavior tests do, never the repository's `eslint.config.mjs`, which ignores
  `__tests__/fixtures/` and loads the built `dist/` (`overrideConfigFile: true`, with the factory's
  result as `overrideConfig` and `cwd` the sample folder). Biome works on copies: each test copies its pairing's sample files into a
  new folder under the operating system's temporary folder, outside the repository, and removes it
  when the test ends, pass or fail. Biome runs there with `--config-path` naming the installed preset
  file, found with Node's module resolution (`@dabay6/biome-config/<preset>`), so no `biome.json`
  of this repository or any other applies. Biome fixes with `check --write`, and reports with
  `check --reporter=json`, whose diagnostics give each rule and line (the session's call). Nothing in
  the repository is written.
- **LOOP-2** One round is Biome, then ESLint, the order of the owner's `lint:fix` scripts. Each file's
  current text is written to its copy; Biome runs once on the whole copy folder with `check --write`;
  each copy is read back and handed to ESLint, one `lintText` per file; ESLint's output is the file's
  text at the end of the round. A file is unchanged when its text at the end of the round is
  identical, character for character, to its text at the start. The loop stops when a round leaves
  every file unchanged, or after five rounds (the session's call: every recon case settled within two).
- **LOOP-2a** Once the loop has stopped, each tool reports once on every file's final text, whether
  the loop settled or not: Biome with
  `check --reporter=json` on the copy folder, ESLint with `lintText` without fixing. These reports
  feed CLASH-2. When the loop didn't settle, the same two reports are also taken on the texts the last
  round started from, to name the rules CLASH-1 lists.
- **LOOP-3** Biome runs from this repository's installed `@biomejs/biome`, started with Node and no
  shell. Its exit code decides nothing, since `biome check` exits non-zero whenever it reports
  anything; the JSON report decides. A run fails the test as a setup error, not as a clash, when it
  can't start, when it prints no JSON report that can be read (as when it crashes), or when the report holds a diagnostic about the run rather than the code: one
  with no file, or whose category is `configuration`, `deserialize` (both seen on 2026-12-11) or
  starts with `internalError`. Every other diagnostic is about the code, including `format`, `parse`
  and `suppressions/` ones, and counts toward CLASH-2.

### Clashes

- **CLASH-1** **Doesn't settle:** the loop reaches its last round with a file still changing. The
  failure names the file and the tool, shows the diff the last round made, and lists the rules each
  tool reported on that file's text at the start of the last round (LOOP-2a).
- **CLASH-2** **Not clean once settled:** a file whose text stopped changing, whether or not every
  other file did, draws any report from either tool in LOOP-2a. The failure names the file, the tool, and each diagnostic's rule and
  line. Because of PAIR-3, any report is a clash: a disable comment that no longer covers its line, a
  rule one tool can't fix that the other's output breaks, or a formatting rule ESLint keeps on that
  Biome's output fails.
- **CLASH-3** **A suppression lost:** the settled text holds fewer `eslint-disable` or `biome-ignore`
  comments than the sample did. The failure names the file and the comments that went missing.

### Known clashes

- **KNOWN-1** Each clash the check finds is settled on the side that causes it (the session's call).
  When an eslint-config rule or option causes it, it is fixed here, by a change that removes the
  clash without turning off a check that projects without Biome rely on; a change that applies only
  under `formatter: 'biome'` (inside `src/biome-compat.ts`) leaves those projects untouched, so it
  always qualifies. When a biome-config setting causes it, the fix is not part of this work: it is
  queued as a work item for biome-config, and the clash is kept here as a recorded clash until a
  biome-config release with the fix is installed. A clash no config change can remove is kept as a
  recorded clash too. Each recorded clash has a comment above its test giving the reason and what
  fixing it would take, and is written as its pairing, file, kind (CLASH-1, -2 or -3) and the set of
  rules or comments involved. The pairing's test leaves out a clash that matches a record on all four
  exactly, and fails on any other, so a recorded clash that grows a new rule fails too. The record's
  own test asserts that the check still finds that clash, matching on the same four.
- **KNOWN-2** The check runs the TypeScript pairing once more without `formatter: 'biome'`, as a guard
  that the setting still matters: across all its files, that run's ESLint reports (LOOP-2a, on the
  final texts and, when the loop didn't settle, on the texts the last round started from) include at
  least one `@stylistic/*` rule that the TypeScript pairing's own run never reports. Nothing else
  about the two runs is compared, so a recorded clash or PAIR-4's suppression case changing shape
  without the setting can't break the guard (the session's call). It guards the 2026-12-10 recon's
  most likely clash, and fails once the setting stops mattering, which is when it becomes the
  default. It is not listed by KNOWN-3, because the guide already tells projects to set
  `formatter: 'biome'`.
- **KNOWN-3** `site/guide/biome.md` lists each recorded clash, with what a project can do about it.
  With none recorded, it says that the check finds no clash for the Biome and biome-config versions
  this repository's `package.json` installs, pointing there rather than naming them, so a version
  bump can't leave the guide stale.

### Output and cost

- **OUT-1** The check runs in `npm test`, in its own test file, and can be run alone with
  `npx vitest run <that file>`.
- **OUT-2** The fix loop runs once per pairing, and once more for KNOWN-2, and every test of that
  pairing (PAIR-5, the clash test, each recorded clash's test) reads the same result. Each pairing
  reuses one `ESLint` instance across its rounds. The loop's run and every test finish within 30
  seconds, the suite's `testTimeout` (`vitest.config.ts`); where the run sits in a setup hook, the
  test file gives that hook the same 30 seconds, since vitest's hook timeout is shorter by default; a run that would not, even with five rounds that never settle,
  is a reason to cut sample files, not to raise the timeout.

## Alternatives considered

- **Fix the known clashes first, without a check.** Rejected by the owner: the packages are public, and
  only a check catches the clash nobody remembers, or the next one.
- **Run the check over copies of real projects.** It found the suppression clash the sample files only
  reproduce. Rejected for now (owner): it depends on projects this repository doesn't control, and it
  is slow. It comes later.
- **Run both tools on a copy of the samples.** ESLint can't: its plugins and type information load
  from this repository, so a copy outside it can't be linted, and a copy inside would be a second
  place to clean up. Biome can, and does (LOOP-1), because its preset loads from one file named on
  the command line.
- **Run Biome in memory too, through standard input.** Checked on 2026-12-11 with Biome 2.5.4: it
  fixes text read from standard input, but reports only that the text isn't fixed, never which rule
  or line, so CLASH-2 couldn't name anything. Rejected (the session's call).
- **Biome's JavaScript API (`@biomejs/js-api`).** It works in memory and returns diagnostics. Rejected:
  it needs Biome 2.6's WebAssembly build while this repository runs Biome 2.5.4, so the check would
  test a different Biome than the one it installs (the session's call).
- **Run Biome on copies inside the repository.** Biome looks upward for a `biome.json`; inside this
  repository, and above all inside a second working copy kept under the main checkout (as
  `.worktrees/` holds), it finds more than one and stops with a "nested root configuration" error (seen on 2026-12-11). A folder outside the repository has
  none above it (the session's call).
- **One sample set per preset (TypeScript, React, Preact, Ink, Vue, HTML, Zod).** Rejected after the
  idea review: biome-config has no preset to pair with four of them, and Biome doesn't format HTML (owner).
- **Count only new reports, against a baseline taken before the loop.** It would let sample files
  carry unfixable problems on purpose. Rejected for clean samples (PAIR-3), which make any report a
  clash and need no baseline (the session's call).
- **Report a known clash in the test output instead of failing.** Rejected: nobody reads a passing
  test's output, and nothing would notice when the clash went away. A recorded clash does both (the
  session's call).
- **vitest's `test.fails` for a known clash.** It passes whenever its test throws, for any reason, so
  it can't tell the known clash from a new one. Rejected for ordinary tests that assert the clash
  exactly (the session's call).
- **Turn off ESLint's side of the four doubled reports here.** Rejected (the session's call, raised
  with the owner): a doubled report isn't a clash, since each tool reports the same code and neither
  undoes the other; and turning the ESLint rules off would take them from projects without Biome,
  the reason `formatter: 'biome'` isn't the default. Which tool owns them goes to the ESLint-only
  add-on item.

## Risks

- **The samples miss a clash.** They hold only the cases someone thought of. Handled in part by PAIR-3
  and PAIR-5, which make every sample give both tools work. The rest is accepted until real projects
  join the check.
- **The check vouches for old versions.** biome-config accepts Biome `>=2.5 <2.7`, and this repository
  tests 2.5.4 only. A project on 2.6 could still clash. Accepted: the Renovate item keeps the installed
  versions current, and the check then tests each new one.
- **A `biome.json` above the temporary folder.** Biome uses the file `--config-path` names, but one
  found above can still trip its nested-root check. Handled by LOOP-3, which reports that as a setup
  error rather than a clash or a pass.
- **A test stopped mid-run leaves a temporary folder behind.** It is outside the repository, and the
  operating system clears it. Accepted.
- **A mistake in a sample file fails like a clash.** A sample that carries a problem neither tool can
  fix fails CLASH-2 on its own. Accepted: the failure names the rule and line (CLASH-2), so the
  mistake shows itself, and the fix is to the sample.
- **The check is slow.** Each round lints with type information. Handled by OUT-2; if the check grows
  past the timeout, it moves to its own script, outside `npm test`.
- **A Biome release changes its output and the check fails for a reason that isn't a clash.** It
  fails in the Renovate pull request that bumps Biome, which is where it should be looked at.

## Left to the builder

- The test file's name, the sample folders' names, and what goes in each sample file, within PAIR-3
  and PAIR-4.
- How the diff in a failure is shown.
- How each clash the check turns up is fixed, within KNOWN-1.
