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
  that Biome's fixes and ESLint's fixes don't undo each other.
- **Dependabot:** GitHub's own service that opens pull requests for new dependency versions, configured by
  `.github/dependabot.yml`. **Renovate** is a third-party service that does the same.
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

- eslint-config doesn't fall behind biome-config or Biome without a pull request saying so.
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
  and of nothing else, through its `allow` list. It checks weekly, as in the owner's other repositories (the
  session's call).
- **BOT-2** The pair is one group, so when both have an update they arrive in one pull request. biome-config
  accepts only some Biome versions (`>=2.5 <2.7` in 1.4.0), so one may need the other.
- **BOT-3** Its commits have the type `chore`, so release-please, which releases on `fix` and `feat`, publishes
  nothing for them.
- **BOT-4** Nothing in this repository merges Dependabot's pull requests or turns on auto-merge for them.

### Version numbers written elsewhere

Dependabot edits only `package.json` and `package-lock.json`, so nothing else may name a version of the pair that
has to match them.

- **PIN-1** `$schema` in `biome.json` is `./node_modules/@biomejs/biome/configuration_schema.json`, the schema of
  the installed Biome, as in biome-config. Today it is a URL with `2.5.4` in it.
- **PIN-2** `__tests__/publish-lockfile.test.ts` passes for any version of biome-config that
  `package-lock.json` resolves from `https://registry.npmjs.org`, and still fails when biome-config is missing
  or resolves from anywhere else. Today it looks for `biome-config-1.3.0.tgz`, so every update would fail. This
  keeps `PKG-5` of `docs/specs/2026-12-05-go-public-npm-design.md`, which names no version.

## Reading the pull request

- **Green:** the new versions install together, the repository's own lint passes with them, and the clash test's
  sample files (the `node`, `react` and `vue` presets) behave as before. It doesn't promise that no other code
  clashes.
- **Red in the clash test:** either a new clash, or a clash the test had recorded as known has changed or gone
  away. The failure says which. The owner fixes it on the pull request's branch, or leaves the pull request open
  until biome-config or eslint-config has a fix.
- **Red in the install step:** the versions don't accept each other yet; see the first risk.

## Alternatives considered

- **Renovate, as in biome-config.** biome-config needs it because its docs state the Biome range on four pages,
  and Dependabot can't edit them. Here the only such text is the `$schema` URL, which PIN-1 removes. Dependabot
  is already used in four of the owner's other repositories, needs no third-party app with write access, and its
  commits are skipped by the commit check (`@dabay6/commit-config`), while Renovate's would have to pass it.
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

- **Biome releases a version biome-config doesn't accept yet.** npm refuses to install the two together (probed:
  `ERESOLVE` with biome-config 1.4.0 and a Biome outside its range). The update waits for the biome-config
  release that accepts it, and the owner hears of the new Biome from Renovate's pull request in biome-config.
  Whether Dependabot meanwhile opens no pull request, or one that fails, wasn't tested; either is accepted, and
  so is a biome-config update held up with it, since it can be moved by hand (the session's call).
- **Dependabot stops, or can't work out an update, and nobody notices.** It looks the same as having nothing to
  update. Accepted by the owner: these updates are rare and low-stakes, GitHub lists Dependabot's runs and errors
  under the repository's Insights, and a check for it could break silently too.
- **Users meet a clash first.** The pull request opens after a version is published: Dependabot waits 3 days by
  default, then for its weekly run. Accepted (the session's call).
- **A bad release runs code in CI.** `npm ci` runs install scripts. The 3 days' wait gives time for one to be
  withdrawn, CI has only read access to the repository, and the jobs that publish run only on `main`.
- **The first pull request is red.** The clash test hasn't run with 1.4.0 and 2.6.12. That is the check doing its
  job, and the pull request is where it gets settled, not this work.
- **The editor finds no schema** for `biome.json` until `npm ci` has run. Only editor hints are lost.

## Left to the builder

- The name of the group, the wording of the comments, and whether the commit prefix includes a scope.
- How PIN-2 reads the lock file, and what test holds BOT-1 to BOT-3.
