# Dependabot keeps eslint-config in step with biome-config

<!-- cspell:words ERESOLVE -->

**Status:** draft.

**Work item:** `2026-12-10-dependabot-biome-updates` (queued as `2026-12-10-renovate-dependency-updates`), on
the branch `feat/dependabot-biome-updates`. It answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, not by the owner.
- **biome-config:** `@dabay6/biome-config`, the owner's shared presets for Biome, a formatter and linter. It is
  published from its own repository.
- **The pair:** `@dabay6/biome-config` and `@biomejs/biome`. This repository installs both as devDependencies,
  pinned to exact versions, so neither reaches the projects that install eslint-config.
- **The clash test:** `__tests__/biome-clash.test.ts`, which runs in `npm test`. It checks, on sample files,
  that Biome and ESLint don't clash: that their fixes don't undo each other, that neither still reports something
  once both have fixed what they can, and that no suppression comment is lost. Its spec is
  `docs/specs/2026-12-11-biome-eslint-clash-check-design.md`.
- **Dependabot:** GitHub's own service that opens pull requests for new dependency versions, configured by
  `.github/dependabot.yml`. **Renovate** is a third-party service that does the same.
- **release-please:** the service that opens this repository's release pull requests, from the types of the commits
  on `main` (`.github/workflows/release.yml`, `release-please-config.json`).
- **The commit check:** the CI job `commits`, which checks each commit of a pull request with
  `@dabay6/commit-config`, the owner's shared commit rules (<https://github.com/dabay6/commit-config>).
- **A queued item:** a work item the owner opened for later, named by its id (`<date>-<slug>`). It isn't started
  and has no branch yet.
- **A group:** Dependabot's setting that puts the updates of several packages in one pull request.

## Intent

The clash test vouches only for the versions of the pair installed here, and nothing moves them. On 2026-12-26
this repository has biome-config 1.3.0 and Biome 2.5.4, while a project that installs the latest gets 1.4.0 and
2.6.12, which the clash test has never run against. This has cost nothing so far, and the two repositories are
rarely out of step. The owner wants to make sure it stays that way.

With this work, a new version of either package brings a pull request here without anyone asking, and CI runs the
clash test on it.

## Goals, non-goals and anti-goals

**Goals:**

- When a new version of the pair can be installed here, a pull request for it appears without anyone asking. (A
  Biome minor biome-config doesn't accept yet can't be, and may hold up a biome-config update; see Risks. New
  Biome majors are left out on purpose, BOT-1a.)
- The result of CI on that pull request comes from how the new versions behave, not from a version number
  written elsewhere in this repository.

**Non-goals:**

- Every other dependency, and the GitHub Actions. The packages shipped to users can change which rules fire in
  their projects, so the owner wants a test that shows that first. That is the queued item
  `2026-12-26-shipped-dependency-updates`, which also decides about the rest.
- Moving the pair by hand in this work. Dependabot's first pull request does it, which also shows that the setup
  works (the session's call).
- A check that notices when Dependabot itself stops (owner; see Risks).
- Any change to biome-config, which stays on Renovate.
- Widening what the clash test covers.

**Anti-goals,** failures even if it technically works:

- A pull request merges by itself.
- An update of the pair publishes a release of eslint-config, although nothing in the package changed.
- Pull requests arrive for packages outside the pair.

## Requirements

### Dependabot

- **BOT-1** `.github/dependabot.yml` has Dependabot check the root `package.json` for new versions of the pair,
  and of nothing else, through its `allow` list. It checks weekly, as in the owner's repositories
  that already use it, such as commit-config (the session's call). Dependabot's default of waiting 3 days after a
  release before proposing it stays, so the file doesn't set `cooldown`
  ([options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)).
  Biome released 22 versions between 2026-08-04 and 2026-12-22, about one a week, so most weeks
  may bring a pull request, or a newer version on the open one.
- **BOT-1a** It never proposes a new major of `@biomejs/biome` (an `ignore` entry for
  `version-update:semver-major`), so once Biome 3 is out, updates within Biome 2 keep coming. biome-config doesn't
  propose a Biome major either: moving to one is work the owner starts, in biome-config first (the session's call).
  A new major of biome-config is proposed like any other version.
- **BOT-2** The pair is one group, so when both have an update they arrive in one pull request. biome-config
  accepts only some Biome versions (`>=2.5 <2.7` in 1.4.0), so one may need the other.
- **BOT-3** Its commits have the type `chore`, so release-please, which releases on `fix` and `feat`, publishes
  nothing for them.
- **BOT-4** Nothing in this repository merges Dependabot's pull requests or turns on auto-merge for them.
- **BOT-5** The pair stays pinned to exact versions: the file sets `versioning-strategy: increase`. Dependabot's
  default may widen a version into a range in a package it takes for a library.

### Version numbers written elsewhere

Dependabot edits only `package.json` and `package-lock.json`, so nothing else may name a version of the pair that
has to match them. Two places do today, and these requirements change both. `docs/go-public-checklist.md` and
the dated specs and plans also name versions, but they record what was true then and have nothing to match, so they
stay.

- **PIN-1** `$schema` in `biome.json` is `./node_modules/@biomejs/biome/configuration_schema.json`, the schema of
  the installed Biome, as in biome-config. Today it is a URL with `2.5.4` in it.
- **PIN-2** `__tests__/publish-lockfile.test.ts` passes for any version of biome-config that
  `package-lock.json` resolves from `https://registry.npmjs.org`, and still fails when biome-config is missing
  or resolves from anywhere else. Today it looks for `biome-config-1.3.0.tgz`, so every update would fail. This
  keeps `PKG-5` of `docs/specs/2026-12-05-go-public-npm-design.md`, which asks for the registry and an exact pin,
  not for one version from then on.
  BOT-5 keeps the exact pin, so this test doesn't check it. The test's other check, that nothing resolves from
  `npm.pkg.github.com`, stays as it is.

## After the merge

Nothing happens until `.github/dependabot.yml` is on `main`. Committing it there is what turns Dependabot's version
updates on; the repository needs no other setting. The first pull request should then update both packages. If none
has come after a week, the Dependabot tab under Insights, Dependency graph, shows when it last ran and any error.

What CI says on a pull request:

- **Green:** the new versions install together, the repository's own lint passes with them, and the clash test's
  sample files (the `node`, `react` and `vue` presets) behave as before. It doesn't promise that no other code
  clashes.
- **Red in the test job:** the failure's text says what it is. The likely ones: a clash the test doesn't know; a
  clash it had recorded as known that has changed or gone away; a sample file one of the tools no longer changes, so
  it tests nothing; or a "setup error", where Biome didn't run properly, for example because it no longer knows a
  setting in biome-config. A setting that is only deprecated may not show: Biome's JSON report, which the test reads,
  leaves such notices out. biome-config's own checks look for them.
- **Red in the lint job:** the new versions have a rule or a default that this repository's own code breaks. It is
  not a clash.
- **Red in every job that installs the root packages** (all but `site`)**:** the versions don't accept each other
  yet; see the first risk.

The owner fixes a red pull request on its own branch, or leaves it open until biome-config or eslint-config has a
fix. Dependabot stops updating a pull request once someone else has pushed a commit to it, so it is then merged or
closed by hand, and a closed one is replaced by the next version's. The commit check skips Dependabot's commits, but
not the owner's. A fix that changes only tests or this repository's own code style isn't typed `fix` or `feat`, or
the merge would publish a release with nothing new in it.

## Alternatives considered

- **Renovate, as in biome-config.** biome-config needs it because its docs state the Biome range on four pages,
  and Dependabot can't edit them. Here, once PIN-1 and PIN-2 are done, there is no such text. Dependabot
  is already used in four of the owner's other repositories, needs no third-party app with write access, and its
  commits are skipped by the commit check, while Renovate's would have to pass it.
  Chosen by the owner on the session's recommendation. The cost is that the two repositories use different
  services.
- **Every dependency at once.** More pull requests, and a green one would not show whether users' rules changed.
- **A workflow in biome-config that opens a pull request here on each release.** Immediate, but it needs a token
  with write access to this repository, and it would miss Biome's own releases.
- **A scheduled job that fails when the pair is behind.** It reports the gap and leaves the update to be done by
  hand.
- **Loose version ranges instead of exact pins.** The lock file would still hold the old versions, so nothing
  would move.

## Risks

- **Biome releases a minor biome-config doesn't accept yet,** such as 2.7. npm refuses to install the two
  together (probed: `ERESOLVE` with biome-config 1.4.0 and a Biome outside its range). The update waits for the biome-config
  release that accepts it, and the owner hears of the new Biome from Renovate's pull request in biome-config.
  Whether Dependabot meanwhile opens no pull request, or one that fails, wasn't tested; either is accepted, and
  so is a biome-config update held up with it, since it can be moved by hand (the session's call). The owner
  releases biome-config, so they know when one is due here.
- **Dependabot can't move two versions that need each other.** That a group handles this is assumed. The first pull
  request won't show it, since biome-config 1.3.0 already accepts Biome 2.6.12; the first biome-config release that
  accepts Biome 2.7 will. If it can't, the owner moves both by hand that once, in one commit.
- **Dependabot stops, or can't work out an update, and nobody notices.** It looks the same as having nothing to
  update. Accepted by the owner: a missed update is low-stakes, GitHub lists Dependabot's runs and errors under the
  repository's Insights, and a check for it could break silently too. Biome releases about weekly, so a month
  with no pull request is itself a sign, unless an older one is still open or Biome has moved past the range
  biome-config accepts.
- **Users meet a clash first.** The pull request opens after a version is published: Dependabot waits 3 days by
  default, then for its weekly run. Accepted (the session's call).
- **A bad release runs code in CI.** On the pull request, CI has only read access to the repository. After a merge
  the publish job (`.github/workflows/release.yml`) runs `npm ci` too, with the right to publish eslint-config to
  npm, so a bad version that was merged could misuse it. That is already so for every dependency here, and this work
  makes new versions of two arrive more often. What stands in the way: Dependabot's 3 days' wait, and the owner's own
  merge. Neither package runs a script on install today (checked for Biome 2.6.12 and biome-config 1.4.0). Accepted
  (the session's call); hardening the publish job would be work of its own, for every dependency.
- **Pull requests for security fixes outside the pair.** Those come from separate repository settings, Dependabot
  alerts and security updates, which `allow` doesn't fully govern. Both are off here (checked 2026-12-26), and this
  work leaves them off.
- **The first pull request is red.** The clash test hasn't run with 1.4.0 and 2.6.12. That is the check doing its
  job, and the pull request is where it gets settled, not this work.
- **The editor finds no schema** for `biome.json` until `npm ci` has run. Only editor hints are lost.

## Left to the builder

- The name of the group, the wording of the comments, and whether the commit prefix includes a scope.
- How PIN-2 reads the lock file, and what test holds BOT-1 to BOT-3 and BOT-5.
  `__tests__/publish-workflows.test.ts` already tests workflow files, and commit-config's
  [`.github/dependabot.yml`](https://github.com/dabay6/commit-config/blob/main/.github/dependabot.yml) is one to
  start from.
