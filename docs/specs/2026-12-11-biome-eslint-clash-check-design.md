# A check that Biome and eslint-config don't clash

**Status:** draft.

**Work item:** `2026-11-10-biome-eslint-agreement`, on the branch `feat/biome-eslint-agreement`. It
answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, not by the owner.
- **biome-config:** `@dabay6/biome-config`, the owner's shared Biome config, published from its own
  repository. This repository installs it as a devDependency (1.3.0, with `@biomejs/biome` 2.5.4).
  Its presets are `base`, `node`, `react` and `vue`.
- **A pairing:** one eslint-config preset, called with `formatter: 'biome'`, together with the
  biome-config preset a project of that kind would use with it.
- **The fix loop:** running Biome's fixes (`biome check --write`: format, safe lint fixes and assist
  actions) and then ESLint's autofix (`eslint --fix`) on the same code, repeatedly, the way a project's
  `lint:fix` script does (`biome check . --write && eslint . --fix`).
- **Settled:** a full round of the fix loop leaves the code unchanged.
- **A clash:** the two configs disagreeing on the same code, in one of the three ways CLASH-1 to
  CLASH-3 define.
- **An expected failure:** a test marked with vitest's `test.fails`. It passes while the code under it
  fails, and fails once that code starts passing, so a clash that goes away can't leave a stale mark.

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

What a session found on 2026-12-10 by messing up the formatting of throwaway copies of two of the
owner's projects and running the fix loop over them (eslint-config 9.6.0, biome-config 1.3.0, Biome
2.5.4):

- **A TypeScript monorepo** (`formatter: 'biome'`): settled in one round with no clash. With
  `formatter: 'biome'` removed, three of its packages reported 351 errors from `@stylistic/quotes`,
  `@stylistic/indent` and `@stylistic/max-len`. This is the likely forgotten clash. A comment in
  another project's ESLint config describes it: without the setting, "neither run ever goes green".
- **A Vue web app** (also `formatter: 'biome'`): Biome re-wrapped code so that an
  `// eslint-disable-next-line id-length` comment no longer sat above the line it was for. `eslint --fix` deleted the comment as
  unused, because `reportUnusedDisableDirectives` is on (`src/base.ts`), and the `id-length` error it
  had hidden appeared. The whitespace left where the comment was then failed the next `biome check`.
- **JSX** (one small file, through `withReact`, `withPreact` and `withInk`): no clash.
- **Doubled reports:** a file of bad code drew the same complaint from both tools in four places:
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
- Every clash the check finds is fixed in this work, or recorded as an expected failure with its
  reason.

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
- Prettier.
- Biome failing with "nested root configuration" when run from the main checkout while worktrees
  with their own `biome.json` sit under `.worktrees/`. It is a Biome setup problem, not a clash.
- A project that also uses biome-config's `biome-only` add-on. That add-on is for projects without
  ESLint (the session's call).

**Anti-goals,** failures even if it technically works:

- The check writes to the committed sample files, or to anything else on disk.
- A clash that goes away leaves its expected failure in place, passing.
- A clash shows up as a test timeout, with nothing saying what clashed.
- The check passes because its sample files never give Biome or ESLint anything to change.

## Requirements

### Pairings and sample files

- **PAIR-1** The check runs three pairings: `withTypescript` with biome-config's `node` preset on
  `.ts` files; `withReact` with the `react` preset on `.tsx` files; and `withVue` with the `vue` preset
  on `.vue` and `.ts` files. Each preset is called with `formatter: 'biome'` and otherwise its defaults.
  The `node` preset is the one the owner's TypeScript projects use (the session's call).
- **PAIR-2** Each pairing has its own folder of sample files under `__tests__/fixtures/`, with a
  `tsconfig.json` that includes them, because the presets lint with type information. No sample
  folder holds a `biome.json`.
- **PAIR-3** The sample files are written badly formatted on purpose, so the fix loop has work to do:
  lines longer than 120 characters, wrong quotes and indentation, missing and extra blank lines, and
  in the React set, JSX elements with several attributes and unsorted props. Once fixed, they carry
  no other problem: nothing either tool reports and can't fix, except behind a suppression comment.
- **PAIR-4** The TypeScript and Vue sets each include the case the 2026-12-10 recon found: an
  `// eslint-disable-next-line` comment above code that Biome will re-wrap.
- **PAIR-5** Each pairing has a test that the sample files aren't already formatted: Biome's first
  pass changes every sample file.

### The fix loop

- **LOOP-1** The fix loop runs in memory. Biome reads each file's text on standard input
  (`--stdin-file-path`, with `--config-path` naming the installed biome-config preset file), and its
  output is the fixed text. ESLint fixes the text through its Node API (`ESLint` with `fix: true`,
  `lintText` with the sample's path). Nothing is written to disk.
- **LOOP-2** One round is Biome, then ESLint, the order of the owner's `lint:fix` scripts. The loop
  stops when a round leaves every file unchanged, or after five rounds (the session's call: every
  recon case settled within two).
- **LOOP-3** Biome runs from this repository's installed `@biomejs/biome`, started with Node and no
  shell. A run that fails to start, or exits with an error that is not a diagnostic, fails the test as
  a setup error, not as a clash.

### Clashes

- **CLASH-1** **Doesn't settle:** the loop reaches its last round with a file still changing. The
  failure names the file and the tool, and shows the diff the last round made.
- **CLASH-2** **Not clean once settled:** after the loop settles, `biome check` (no `--write`) or ESLint
  reports anything on a file. The failure names the file, the tool, and each diagnostic's rule and
  line. Because of PAIR-3, any report is a clash: a disable comment that no longer covers its line, a
  rule one tool can't fix that the other's output breaks, or a formatting rule ESLint keeps on that
  Biome's output fails.
- **CLASH-3** **A suppression lost:** the settled text holds fewer `eslint-disable` or `biome-ignore`
  comments than the sample did. The failure names the file and the comments that went missing.

### Known clashes

- **KNOWN-1** Each clash the check finds is either fixed by a change to this package's config, when
  the change removes the clash without turning off a check that projects without Biome rely on, or
  kept as an expected failure. Its test asserts the clash's kind and rules, not only that something
  failed, and a comment above it gives the reason and what fixing it would take.
- **KNOWN-2** The check runs the TypeScript pairing once more without `formatter: 'biome'`, as an
  expected failure asserting that ESLint reports `@stylistic/*` rules. It records the 2026-12-10 recon's
  most likely clash, and fails once the setting stops mattering, which is when it becomes the default.
- **KNOWN-3** `site/guide/biome.md` lists each clash kept as an expected failure, with what a project
  can do about it.

### Doubled reports

- **DUP-1** `prefer-const`, `@typescript-eslint/prefer-enum-initializers` and
  `@typescript-eslint/no-empty-object-type` are turned off with the comment `// migrated to biome`,
  as this package's other rules Biome covers already are (`src/base.ts`, `src/typescript.ts`). Biome
  reports the same code with `useConst`, `useEnumInitializers` and `noBannedTypes` (the session's call).
  The comment is what the queued ESLint-only add-on item looks for, so the three come back for
  projects without Biome.
- **DUP-2** `@typescript-eslint/prefer-optional-chain` stays on. It uses type information and finds
  cases Biome's `useOptionalChain` doesn't, so both may report the same line (the session's call).

### Output and cost

- **OUT-1** The check runs in `npm test`, in its own test file, and can be run alone with
  `npx vitest run <that file>`.
- **OUT-2** Each pairing reuses one `ESLint` instance across its rounds. The whole check finishes within
  the suite's 30-second test timeout (`vitest.config.ts`).

## Alternatives considered

- **Fix the known clashes first, without a check.** Rejected by the owner: the packages are public, and
  only a check catches the clash nobody remembers, or the next one.
- **Run the check over copies of real projects.** It found the suppression clash the sample files only
  reproduce. Rejected for now (owner): it depends on projects this repository doesn't control, and it
  is slow. It comes later.
- **Run the real commands on a copy of the samples in a temporary folder.** It would match a
  project's `lint:fix` exactly. Rejected: biome-config and the ESLint plugins resolve from this
  repository's `node_modules`, so a copy outside it can't load them, and a `biome.json` inside it
  could trip Biome's nested-root check. Running in memory (LOOP-1) avoids both (the session's call).
- **One sample set per preset (TypeScript, React, Preact, Ink, Vue, HTML, Zod).** Rejected after the
  idea review: biome-config has no preset to pair with four of them, and Biome doesn't format HTML (owner).
- **Count only new reports, against a baseline taken before the loop.** It would let sample files
  carry unfixable problems on purpose. Rejected for clean samples (PAIR-3), which make any report a
  clash and need no baseline (the session's call).
- **Report a known clash in the test output instead of failing.** Rejected: nobody reads a passing
  test's output, and nothing would notice when the clash went away. Expected failures do both (the
  session's call).
- **Turn off the ESLint side of all four doubled rules.** Rejected for `prefer-optional-chain` (DUP-2).

## Risks

- **The samples miss a clash.** They hold only the cases someone thought of. Handled in part by PAIR-3
  and PAIR-5, which make every sample give both tools work. The rest is accepted until real projects
  join the check.
- **The check vouches for old versions.** biome-config accepts Biome `>=2.5 <2.7`, and this repository
  tests 2.5.4 only. A project on 2.6 could still clash. Accepted: the Renovate item keeps the installed
  versions current, and the check then tests each new one.
- **Biome's stdin output differs from what it writes to a file.** Biome applies the same fixes either
  way. If a case is found where they differ, the check runs that tool on a file instead.
- **The check is slow.** Each round lints with type information. Handled by OUT-2; if the check grows
  past the timeout, it moves to its own script, outside `npm test`.
- **A Biome release changes its output and the check fails for a reason that isn't a clash.** It
  fails in the Renovate pull request that bumps Biome, which is where it should be looked at.

## Left to the builder

- The test file's name, the sample folders' names, and what goes in each sample file, within PAIR-3
  and PAIR-4.
- How the diff in a failure is shown.
- How each clash the check turns up is fixed, within KNOWN-1.
