# Move eslint-config to commit-config 2.0.0

<!-- cspell:ignore cancelled generalises neighbour lifes -->
<!-- cspell:words aeiou affordances antislop artboard azat backlink combinators destructures dogfooded dogfooding -->
<!-- cspell:words dogfoods enoent eresolve evenodd fallowrc hashtable impls importability kitajs misconfig notmatch -->
<!-- cspell:words pkgs realpath repotting splittable subfolders typechecks unhoistable unshadowed upstreaming -->

**Status:** draft.

**Work item:** `2026-12-26-move-to-commit-config-2`, on the branch `feat/move-to-commit-config-2`. It answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, for the owner to check in it.
- **The package:** `@dabay6/commit-config`, the owner's npm package that checks commit messages and spelling in the
  dabay6 repositories.
- **The README:** the package's, at version 2.0.0:
  <https://github.com/dabay6/commit-config/blob/commit-config-v2.0.0/README.md>. The copy in `node_modules/` is an older
  one until 2.0.0 is installed.
- **The settings,** all in `commit-config.jsonc`: `words` lists words allowed everywhere; `skip` lists files that are
  not spell-checked; `exceptions` allows words in the files it names only. `britishWords` allows a word that is on the
  British list, which `words` cannot, and may stand at the top level or in an exception.
- **The British list:** the package's list of British spellings. It refuses each one and names the American spelling.
- **The trial:** version 2.0.0 run on a throwaway copy of `main` (4c92ae4) on 2026-12-26, before this spec was written.
  With the settings and corrections below, its check ended with no problems. The builder's counts may differ slightly,
  since documents have been added since.
- **release-please:** the tool that writes this package's version and changelog from its commits
  (`release-please-config.json`). **The work-item tool:** the owner's tool for work items and worktrees, which reads
  `yak.json`.

## Intent

With version 1 of the package, each repository copied its git hook, spelling settings and CI step from the README, and
the copies became different from one another. Version 2.0.0 brings all of that itself. A repository installs one
package, runs one `setup` command, adds one CI step, and edits one file, `commit-config.jsonc`.

This repository is on 1.2.2, with its own copy of each piece. Its `spell` script names no files and CI does not run it,
so nothing checks the spelling in its files. The owner wants the move "to help bring all projects that use commit-config
more inline, so that each project isn't doing something different from another project".

## Goals, non-goals and anti-goals

**Goals:**

- This repository uses the package exactly as the README sets it up.
- Every file git tracks is spell-checked, old specs and plans included, but for the files the package always skips and
  the one SPELL-1 names.
- A pull request that fails the check cannot be merged, once the owner has done CI-3.

**Non-goals:**

- Moving any other repository, or changing the package. The owner sees to the package's own repository, which still
  skips its specs and plans.
- Having Dependabot update the package (the session's call). The README suggests it, but
  `docs/specs/2026-12-26-dependabot-biome-updates-design.md` limits Dependabot here to Biome and biome-config, and
  leaves every other package to its own work item, `2026-12-26-shipped-dependency-updates`.

**Anti-goals,** failures even if it technically works:

- A wrapper, script or setting of this repository's own, outside `commit-config.jsonc`, that changes how the package
  works here.
- A correction that changes what an old document says.

## Requirements

### Setup

The README's section "Moving onto the package" gives the order: install, run `setup`, move the settings, delete the old
files, then run `check`, which fails while an old config is there. `setup` also writes a first, empty
`commit-config.jsonc`.

- **SETUP-1** `@dabay6/commit-config` is pinned to exactly 2.0.0 in `devDependencies`. `husky`, `cspell` and
  `@commitlint/cli`, which the package brings or replaces, are removed from there, and so is the `spell` script.
- **SETUP-2** The files that the package's `setup` command writes are committed as it wrote them: `cspell.config.mjs`,
  the files in `.githooks/`, and the `prepare` script `dabay6-commit-config hooks` in place of `husky`. One of the
  hooks is new here: `pre-commit` spell-checks the files in each commit. `commit-msg` checks the message, as today.
- **SETUP-3** `.husky/`, `.cspell/`, `cspell.json` and `commitlint.config.mjs` are deleted. The `!/.husky/_/` line in
  `yak.json` stays (the session's call): husky's `.husky/_/` folder, which git ignores, remains in clones made before
  the move, and the line keeps the work-item tool from offering to copy it into new worktrees.

### Spelling

- **SPELL-1** `commit-config.jsonc` skips one path, `src/types/rule-options.generated.ts`. That file is generated from
  other packages' rule options, and its words are theirs.
- **SPELL-2** `words` holds the names and technical terms the check refuses without it, and no others (the session's
  call): 65 in the trial. Of those, 35 come from `.cspell/project-words.txt`, whose other entries the package already
  knows, and 30 are new. A plain misspelling is corrected, never added. The words are allowed everywhere, and not only
  in the files that hold them, since each is a name or a term that later text and messages may use too. The 30 new ones:
  `aeiou`, `affordances`, `antislop`, `artboard`, `azat`, `backlink`, `combinators`, `destructures`, `dogfooded`,
  `dogfooding`, `dogfoods`, `enoent`, `eresolve`, `evenodd`, `fallowrc`, `hashtable`, `impls`, `importability`,
  `kitajs`, `misconfig`, `notmatch`, `pkgs`, `realpath`, `repotting`, `splittable`, `subfolders`, `typechecks`,
  `unhoistable`, `unshadowed` and `upstreaming`.
- **SPELL-2a** `cancelled`, in `ignoreWords` in today's `cspell.json`, moves nowhere: the package always allows it where
  GitHub's workflow files need it, and the trial found it nowhere else.
- **SPELL-3** A British spelling in ordinary text or a comment is corrected to the American one, in old specs and plans
  too, and in code comments they quote: 35 places in the trial, all under `docs/`. Only the spelling changes. This is
  the owner's decision, and an exception to the rule in `.claude/rules/yak/work-items.md` that a dated spec is never
  rewritten after approval.
- **SPELL-4** Seven more places, in four files, keep the word the check refuses, each allowed by an exception for its
  file alone:

  | File | Words | Allowed by | Why it stays |
  |---|---|---|---|
  | `docs/plans/2026-11-09-brand-tooling.md` | `generalises`, twice | `britishWords` | quotes the word list of its day, which held it |
  | `docs/plans/2026-12-05-docs-site.md` | `generalises`, `neighbour` | `britishWords` | the same |
  | `docs/plans/2026-12-05-go-public-npm.md` | `generalises`, `neighbour` | `britishWords` | the same |
  | `docs/specs/2026-11-09-brand-assets-design.md` | `lifes` | `words` | "Still lifes" is right; cspell suggests "lives" |

- **SPELL-5** The comments already in files that allow a word there, `cspell:ignore` and `cspell:words`, stay (the
  session's call). The README names the first; the second is cspell's own, and worked in the trial too. This spec and
  its plan use them for the words they quote.

### CI and merging

- **CI-1** The job `commits` in `.github/workflows/ci.yml` runs `npx --no-install dabay6-commit-config check` in place
  of `dabay6-commit-check`. Its other steps already match the README's and stay.
- **CI-2** The job's display name, `Commit messages` today, and the comment above it say what it now checks: the setup,
  every file, and a pull request's messages; on a push, all but the messages (the session's call). Its id stays
  `commits`, which the job `ci` still lists in `needs`.
- **CI-3** After the merge, the owner makes `ci` a required check on `main`: on GitHub, in this repository's Settings,
  Rules, Rulesets, a new branch ruleset for the default branch that requires the status check `ci`. The README asks for
  the job that runs the check; `ci` fails when that job or any other does, so requiring it covers them all. The pull
  request cannot do this, so its description repeats the step.

### Release and proof

- **REL-1** No commit is of a type that makes release-please publish a version (`feat`, `fix` or `deps`) or marked as
  a breaking change, since nothing changes for users of `@dabay6/eslint-config`.
- **DONE-1** `npx --no-install dabay6-commit-config check` ends with 0 setup problems and 0 spelling problems, and this
  repository's lint, type checks and tests still pass.
- **DONE-2** In a clone where `npm ci` has run, a commit with a bad message is refused, and so is one that stages a file
  holding a word from the British list.
- **DONE-2a** In the diff, every changed line of a document under `docs/` that existed before this work differs only in
  the spelling of a word.
- **DONE-3** The pull request's own CI run passes with the new step.

## Alternatives considered

- **Skip `docs/specs` and `docs/plans`,** as the package's own repository does. Rejected by the owner: it is one of the
  ways repositories differ, and it would leave later specs and plans unchecked.
- **Allow the British spellings in old documents** with an exception for those folders. Rejected: it would let the same
  spellings into every later spec and plan, or need a list of the 18 files, to keep spellings nobody chose.
- **Allow those words with a `cspell:ignore` comment in each file.** Rejected: it would add to old documents, which
  otherwise change only in spelling, and the reason would not be in the one settings file.
- **Allow `generalises`, `neighbour` and `lifes` at the top level.** Rejected: that allows them in every file and
  message.
- **Stay on 1.2.2 until the other repositories move.** Rejected: each moves in its own pull request, and the rules
  settled here can then be reused.

## Risks

- **Checks that go quiet in this clone.** Every worktree shares git's `core.hooksPath` setting. After the move it points
  at `.githooks/`, which a branch from before the move does not have, so commits there are not checked. The other way
  round, `npm ci` on such a branch points it back at husky, and moved worktrees are not checked. Both are as the README
  describes: update the old branch, or run `npm ci` in a moved worktree. CI checks each pull request either way.
- **New worktrees refuse every commit,** even one of documents only, until `npm ci` has run there. The hook says so.
- **A release pull request waits for the owner.** GitHub does not start CI on the pull requests release-please opens
  until the owner starts it from the pull request's page. The last three (#48, #51 and #53) waited that
  way, so it is no new step, but once `ci` is required it can no longer be passed over. The package's own repository
  avoids the wait with a stored token of the owner's; adding one here is not part of this work (the session's call).
- **Slower commits.** Two hooks run on each commit, about 3.4 seconds by the README's measure. Accepted: a wrong
  spelling is caught before it is committed.
- **An update that refuses more.** A later version of the package can refuse words that pass today. The exact pin
  holds the package still, and `package-lock.json` holds cspell's dictionaries, which come in by version range. So that
  happens only in a pull request that changes one of the two, where CI shows it.
- **The work-item tool's own spell check** of specs and plans runs the `cspell` command in `node_modules/.bin/`. After
  the move it is there only because the package brings cspell, as in the trial. If a later version stopped doing so,
  that check would have no cspell, while the package's own check would still run.
- **Going back.** Reverting the pull request brings back 1.2.2 and its files; each clone then runs `npm ci` again.

## Left to the builder

- The order of the commits, so that each passes the hooks in force when it is made.
- The new display name of the CI job, and the wording of its comment.
- The order of `words`, and comments in `commit-config.jsonc` that say why an entry is there.
