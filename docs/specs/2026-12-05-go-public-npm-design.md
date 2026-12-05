# Make eslint-config public and publish it to npm
<!-- cspell:words Remel -->

**Status:** draft.

**Work item:** `2026-11-10-go-public-npm`. No issue.

## Intent

`@dabay6/eslint-config` is in a private repository and published only to GitHub Packages. The
license field says `UNLICENSED`. To install it, a project needs a GitHub token and an `.npmrc` line
that maps the `@dabay6` scope to `https://npm.pkg.github.com`. The owner wants it to be useful to
"someone who stumbles upon this and thinks it would make their life easier when it comes to getting
eslint setup for a project". That person can't install it today.

The documentation site (`site/`, spec `2026-12-05-docs-site-design.md`) is merged, and it was the
owner's condition for going public. Its install instructions already say
`npm i -D @dabay6/eslint-config eslint`, and `.github/workflows/pages.yml` already skips the deploy
while the repository is private.

`@dabay6/biome-config`, the shared Biome config this repo installs as a devDependency, is going
public on npm through its own separate work. The owner wants both packages to go public on the same
day.

This work does everything eslint-config needs to go public. **Merging this branch is the launch**
(the owner's decision): after the merge, the release that follows is the first version on npm,
following the launch steps in this spec.

## Goals, non-goals and anti-goals

**Goals:**

- A stranger installs the package from npmjs with `npm i -D @dabay6/eslint-config eslint`, with no
  `.npmrc` and no token.
- The package is MIT licensed, and both the repository and the npm page say so.
- Every release after the first publishes from CI through npm trusted publishing (OIDC), with
  provenance and no stored npm token.
- Someone who clones the public repository can run `npm ci` and the checks without any credentials.
- Before this branch merges, nothing in the repository, its history, its specs or its pull requests
  exposes a secret or names a private project.

**Non-goals:**

- Making biome-config public. That is its own work, and this spec only depends on its result.
- Moving the owner's other projects off their `@dabay6` GitHub Packages `.npmrc` line. They live in
  other repositories (the session's call).
- Rewriting dated specs that mention GitHub Packages or `UNLICENSED`. Dated specs are never
  rewritten after approval.
- Changing what the configs or rules do.

**Anti-goals,** failures even if it technically works:

- The first npm version reuses a version number already published to GitHub Packages, so the same
  number names two different tarballs.
- The package lands on npm as restricted (private), so `npm i` fails for everyone but the owner.
- The docs point strangers at `npm i` while nothing is on npm yet.
- The release workflow keeps npm token auth around "just for the first publish".
- The site or README a stranger reads names the owner's private projects.

## Requirements

### Package metadata

- **PKG-1** `package.json` `license` is `MIT`, and a `LICENSE` file with the MIT text, copyright
  "Remel Pugh", is at the repository root.
- **PKG-2** `package.json` `publishConfig` is `{ "access": "public" }`. The `registry` key is
  removed, so publishing goes to npmjs and a scoped package publishes as public. (The session's
  call, from the idea review: removing `publishConfig` entirely would make the first publish of a
  scoped package restricted.)
- **PKG-3** `package.json` has `homepage` set to `https://dabay6.github.io/eslint-config/` and
  `bugs` set to `https://github.com/dabay6/eslint-config/issues`, so the npm page links to the docs
  and the issue tracker. Its `description` no longer says "for dabay6 Node projects", so a stranger
  doesn't read it as not meant for them. (The session's call, wording left to the builder.)
- **PKG-3a** `package.json` has a `prepack` script that runs `npm run build`, so every publish,
  by hand or from CI, ships a fresh `dist`. (The session's call.)
- **PKG-4** The committed `.npmrc` no longer maps `@dabay6` to `https://npm.pkg.github.com`. If
  that is its only line, the file is removed.
- **PKG-5** `package-lock.json` resolves `@dabay6/biome-config` from `https://registry.npmjs.org`,
  at a version published there, and no entry in it resolves from `npm.pkg.github.com`. This can
  only be done once biome-config is on npm (see LAUNCH-1).

### CI

- **CI-1** No job in `.github/workflows/ci.yml` writes a GitHub Packages token to `~/.npmrc`, and the
  workflow's `permissions` no longer include `packages: read`. Comments that explain the GitHub
  Packages auth are removed or reworded.

### Release

- **REL-1** The `publish` job in `.github/workflows/release.yml` publishes to npmjs through npm
  trusted publishing. It has `id-token: write` and `contents: read` in its own `permissions`, has no
  `packages: write` (neither does the workflow), has no GitHub Packages token step, and stores no npm
  token.
- **REL-2** The `publish` job runs `npm publish` with an npm CLI of version 11.5.1 or later, which
  trusted publishing needs. Node 22's bundled npm is 10.x, so the job upgrades npm or uses a Node
  version whose bundled npm is new enough.
- **REL-3** Releases published by CI carry npm provenance. Trusted publishing generates it
  automatically, but only for a public repository, so the first CI publish comes after the flip
  (LAUNCH-4). The job doesn't need to pass `--provenance` itself.
- **REL-4** The `publish` job runs only when the repository variable `NPM_PUBLISH` is `true`, in
  addition to its existing `release_created` condition. While the variable is unset or anything
  else, the job is skipped, not failed. (The session's call: the first release has to be published
  by hand, because npm can't set up a trusted publisher for a package that doesn't exist yet, and
  this keeps CI from failing that release. The variable also stays as an off switch for publishing.)

### Docs

- **DOC-1** No file a stranger reads (`README.md`, `site/`, `src/rules/*.md`) names a project or
  organization that the owner marks as private in SCAN-2's list. Each sentence that did says what it
  means without the name. `site/guide/stock-rules.md` (`hsp-dev-os`) and `site/guide/workspace.md`
  (`datastream`) are the known cases.
- **DOC-2** The ESLint 9 note in `site/guide/index.md` no longer tells readers to pin
  `@dabay6/eslint-config@^1`, because no 1.x is on npm. It says only that ESLint 9 isn't supported.
- **DOC-3** The README and site install instructions stay a plain `npm i -D @dabay6/eslint-config
  eslint`, with no `.npmrc` or token step.

### Release version

- **VER-1** The branch carries at least one commit whose Conventional Commit type makes
  release-please cut a new minor version after 9.4.0 (for example `feat: publish to npm`). That
  release is the first version on npm. No version already on GitHub Packages is published to npm.
  (The owner chose a fresh release. Minor rather than major is the session's call: nothing changes
  for code that uses the package, and the registry move is covered by LAUNCH-7.)

### Pre-merge scan

The scans run before this branch merges, not just before the visibility flip, because merging
leads straight to a public npm publish (LAUNCH-3), and anything found after that needs another pull
request or a history rewrite. (The session's call, from the zoom-out review.)

- **SCAN-1** The full git history of every branch is scanned for secrets with gitleaks, and every
  finding is either shown to be a false positive or dealt with.
- **SCAN-2** The owner gives a list of names that are private (projects and organizations). The
  history (file contents and commit messages), every tracked file (including `docs/`, `.github/`
  and `.claude/`), and the titles, bodies and comments of the repository's pull requests and issues are searched for
  them. Each hit is listed for the owner, who decides whether it stays. The same pass lists every
  committed file that came from a third party with its own license. (Nothing under `.claude/` is
  tracked today, because the agent skills are in `.git/info/exclude`, so this is expected to come
  up empty.)
  For each one, the owner chooses: its upstream license is committed beside it, or it stops being
  tracked. That way the root MIT `LICENSE` doesn't claim to cover it.
- **SCAN-3** The results of SCAN-1 and SCAN-2 are written up for the owner, and this branch's pull
  request does not merge (LAUNCH-2) until the owner has read them, every hit they chose to remove is
  gone, and every third-party file has its license or is no longer tracked.

### Launch

The launch is a checklist the owner runs, written in the repository at a path left to the builder,
in this order. (The order is the session's call. It makes sure nothing points at a package that
isn't there, and no release reaches CI's publish step before CI can publish.)

- **LAUNCH-1** biome-config is published on npmjs. Only then are PKG-5 and the CI checks on this
  branch's pull request able to pass.
- **LAUNCH-2** Once SCAN-3 is done, this branch's pull request is green and merged.
  release-please then opens a release pull request for the next minor version (VER-1).
- **LAUNCH-3** The release pull request is merged with `NPM_PUBLISH` unset, so CI creates the tag and
  GitHub release and skips the publish (REL-4). The owner then checks out that tag, runs `npm ci` and
  `npm run build` there, confirms with `npm config get @dabay6:registry` that nothing in their own
  user `.npmrc` maps `@dabay6` to GitHub Packages, logs in to npmjs, and runs `npm publish`.
- **LAUNCH-4** The repository is made public. The owner turns on GitHub Pages
  (source: GitHub Actions) and runs the `pages` workflow by hand for the first deploy.
- **LAUNCH-5** The owner adds a trusted publisher for `@dabay6/eslint-config` on npmjs: repository
  `dabay6/eslint-config`, workflow `release.yml`. The owner then sets the package to disallow token
  publishing and sets the repository variable `NPM_PUBLISH` to `true`. The next release has to
  publish successfully within two days of adding the trusted publisher, or npm expires that
  configuration and it has to be added again.
- **LAUNCH-6** The next release publishes through CI with provenance, and its npm page shows the
  provenance badge.
- **LAUNCH-7** If GitHub Packages supports deprecating npm package versions, the owner deprecates the
  `@dabay6/eslint-config` versions there with a message pointing to npmjs. If it doesn't, this step
  is skipped. Nothing on GitHub Packages is deleted (the owner's decision).

## Alternatives considered

- **Keep the registry on GitHub Packages and only make the repository public.** Rejected: strangers
  would still need a GitHub token to install, which defeats the point.
- **Do the prep on this branch but switch the registry on launch day in a separate change.** Rejected
  by the owner, who wants merging this branch to be the launch, timed with biome-config's.
- **First publish from CI with a temporary npm token secret.** It would have kept CI as the only
  publisher. Rejected by the owner: setting up a secret only to replace it straight away is
  pointless.
- **Hand-publish the current version (9.1.0 or 9.4.0) from `main`.** Rejected: that number already
  names a different tarball on GitHub Packages (licensed `UNLICENSED`, without the newer commits), so
  one version would mean two things.
- **Let CI's publish step fail on the first release instead of adding `NPM_PUBLISH`.** Rejected: a
  red release run would be the expected outcome of every launch, and the failed run is easy to
  mistake for a real problem. The variable is one line and doubles as an off switch.
- **Delete the GitHub Packages versions.** Rejected by the owner: existing lock files still resolve
  them.
- **Hand-review the history instead of scanning it.** Rejected: it doesn't cover thousands of lines
  of history reliably, and gitleaks does.

## Risks

- **biome-config isn't on npm when this pull request is ready.** `npm ci` fails and the branch can't
  go green. Handled by LAUNCH-1. The two launches are ordered, and this pull request waits.
- **The hand publish goes to the wrong registry or ships a stale build.** A user-level `.npmrc` that
  maps `@dabay6` would send it to GitHub Packages. With no `prepack` script, an old local `dist`
  would ship. Handled by LAUNCH-3: the publish is from a clean checkout of the release tag, after
  `npm ci` and `npm run build`, with the scope mapping checked first. The first version has no
  provenance. That is accepted, because every later release has it (REL-3).
- **A release pull request merges before the trusted publisher exists.** With `NPM_PUBLISH` unset,
  the publish job is skipped (REL-4), so nothing fails. That version just isn't on npm until the owner
  publishes it by hand the same way.
- **The trusted-publisher configuration expires.** npm expires a new configuration that hasn't
  published within two days. Handled by LAUNCH-5's note: add it when a release is ready to merge, or
  add it again.
- **Existing projects silently stop getting updates.** Any project with
  `@dabay6:registry=https://npm.pkg.github.com` keeps resolving from GitHub Packages and never sees
  the npm releases. Every active dabay6 TypeScript project uses this package (owner). Handled by
  LAUNCH-7 where GitHub Packages allows it. Moving those projects over is a non-goal here.
- **Something private goes public with the history.** Making the repository public exposes every
  commit, author email, spec, plan, pull request and Actions log, including commits merged in from
  another project (see `ci.yml`'s commitlint comment). The owner knows of nothing sensitive. Handled
  by SCAN-1 to SCAN-3 before this branch merges.
- **The npm CLI on the runner is too old for trusted publishing.** Handled by REL-2.

## Left to the builder

- How REL-2 gets npm 11.5.1 or later (upgrading npm in the job, or another Node version).
- Where the launch checklist lives and how it's worded, as long as it has the steps and order of
  LAUNCH-1 to LAUNCH-7.
- How the gitleaks scan runs (installed tool, container or action) and how SCAN-2's list of private
  names is made. The list itself comes from the owner.
- The exact rewording of the DOC-1 and DOC-2 sentences.
- Whether the `release.yml` comments are rewritten or removed.
