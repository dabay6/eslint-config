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

Throughout, **the owner's decision** marks a choice the owner made in the brainstorm, and **the
session's call** marks a choice the agent that wrote this spec made, which the owner can overturn
when approving it. **The builder** is whoever plans and builds this work from the spec. Several of the session's calls came from fresh reviews of the idea and of this
spec, kept on the work item's brainstorm record.

## Goals, non-goals and anti-goals

**Goals:**

- A stranger installs the package from npmjs with `npm i -D @dabay6/eslint-config eslint`, with no
  `.npmrc` and no token.
- The package is MIT licensed, and both the repository and the npm page say so.
- Every release after the trusted publisher is set up (LAUNCH-5) publishes from CI through npm trusted publishing (OIDC), with
  provenance and no stored npm token.
- Someone who clones the public repository can run `npm ci` and the `package.json` scripts CI runs
  (build, typecheck, lint, test) without any credentials.
- Before this branch merges, nothing in the repository, its history, its specs or its pull requests
  exposes a secret, and every mention of a private name has been shown to the owner. Only the ones
  the owner chose to keep remain.

**Non-goals:**

- Making biome-config public. That is its own work, and this spec only depends on its result.
- Moving the owner's other projects off their `@dabay6` GitHub Packages `.npmrc` line. They live in
  other repositories (the session's call).
- Rewriting dated specs that mention GitHub Packages or `UNLICENSED`. Dated documents change only
  to remove private names (DOC-1).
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
- **PKG-2** `package.json` `publishConfig` is
  `{ "access": "public", "registry": "https://registry.npmjs.org/" }`, so a scoped package
  publishes as public and the intended registry is stated in the package. Whether it beats a
  user-level `@dabay6:registry` mapping isn't relied on, because LAUNCH-3 checks the target before
  publishing. (The session's
  call: removing `publishConfig` entirely would make the first publish of a
  scoped package restricted.)
- **PKG-3** `package.json` has `homepage` set to `https://dabay6.github.io/eslint-config/` and
  `bugs` set to `https://github.com/dabay6/eslint-config/issues`, so the npm page links to the docs
  and the issue tracker. Its `description` no longer says "for dabay6 Node projects", so a stranger
  doesn't read it as not meant for them. (The session's call, wording left to the builder.)
- **PKG-3a** `package.json` has a `prepack` script that runs `npm run build`, so every publish,
  by hand or from CI, ships a fresh `dist`. The `publish` job's separate `npm run build` step is
  removed, so it doesn't build twice. (The session's call.)
- **PKG-4** The committed `.npmrc` no longer maps `@dabay6` to `https://npm.pkg.github.com`. If
  that is its only line, the file is removed.
- **PKG-5** `package-lock.json` resolves `@dabay6/biome-config` from `https://registry.npmjs.org`,
  at a version published there, and no entry in it resolves from `npm.pkg.github.com`. This can
  only be done once biome-config is on npm (see LAUNCH-1). `package.json` keeps pinning
  `@dabay6/biome-config` to an exact version, and that version is changed to the one published on
  npm if it isn't `1.1.0`.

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
  addition to its existing `release_created` condition. It is an Actions variable, set in the
  repository's Settings under Secrets and variables, Actions, Variables, and the workflow reads it
  as `vars.NPM_PUBLISH`. While the variable is unset or anything
  else, the job is skipped, not failed. (The session's call: the first release has to be published
  by hand, because npm can't set up a trusted publisher for a package that doesn't exist yet, and
  this keeps CI from failing that release. The variable also stays as an off switch for publishing.)

### Docs

- **DOC-1** No tracked file names a private project or organization: any of the owner's projects
  other than eslint-config and biome-config (the owner's decision). Public third-party projects,
  such as ESLint plugins or antfu's packages, aren't private (the session's call). This covers the
  dated documents under `docs/specs/`, `docs/plans/` and `docs/research/` too. The owner allowed them
  to be edited for this, since most were written outside the work-tracking tool's never-rewritten rule. An edit
  there removes or replaces the name and changes nothing else. The known cases are
  `site/guide/stock-rules.md` and `site/guide/workspace.md` (each naming a private project),
  `.github/copilot-instructions.md`, `.gitignore`, `CHANGELOG.md` (which names a private project and the
  rule prefix taken from it) and many dated documents. Each sentence that named one says what it means
  without the name. The marked, do-not-edit blocks in `.gitignore` are written by a tool configured
  outside this repository, so the owner changes the name there and the block is regenerated.
  Released `CHANGELOG.md` entries are edited the same way, keeping their links. Hits SCAN-2 reports
  that the owner chooses to keep are the only exception.
- **DOC-2** The ESLint 9 note in `site/guide/index.md` no longer tells readers to pin
  `@dabay6/eslint-config@^1`, because no 1.x is on npm. It says only that ESLint 9 isn't supported.
- **DOC-3** The README and site install instructions stay a plain `npm i -D @dabay6/eslint-config
  eslint`, with no `.npmrc` or token step.

### Release version

- **VER-1** The branch carries at least one commit whose Conventional Commit type makes
  release-please cut a new minor version after 9.4.0 (for example `feat: publish to npm`). The pull
  request is merged with a merge commit, as this repository's pull requests are, so that commit
  reaches `main` as written. If it is squash-merged instead, the pull request title carries the type.
  That
  release is the first version on npm. No version already on GitHub Packages is published to npm.
  (The owner chose a fresh release. Minor rather than major is the session's call: nothing changes
  for code that uses the package, and the registry move is covered by LAUNCH-7.)

### Pre-merge scan

The scans run before this branch merges, not just before the visibility flip, because merging
leads straight to a public npm publish (LAUNCH-3), and anything found after that needs another pull
request or a history rewrite. (The session's call.)

- **SCAN-1** A fresh `git clone --mirror` of the GitHub repository is scanned for secrets with
  gitleaks. A mirror holds every ref GitHub will expose once the repository is public: every remote
  branch and tag, and the pull request refs (`refs/pull/*`), not only the branches checked out here. Each finding
  is either shown to be a false positive or treated as a real secret. A real secret is revoked or
  rotated at its source before the merge, whatever else happens. Whether the history is also
  rewritten to remove it is the owner's decision, made when the finding comes up. Rewriting alone
  doesn't remove a commit GitHub has already stored: pull request refs and commits reachable by SHA
  stay visible until GitHub Support purges them. So the choice put to the owner is a rewrite plus a
  GitHub Support request, or publishing a fresh repository without the old history (see
  Alternatives).
- **SCAN-2** The owner gives a list of private names: their projects and organizations other than
  eslint-config and biome-config. The history of the
  same mirror (file contents and commit messages), every tracked file, and the titles, bodies and comments of the
  repository's pull requests and issues are searched for them. Each hit is listed for the owner, who
  decides for each whether it stays or is removed. A hit in a tracked file is removed by a commit on
  this branch (DOC-1). A hit in pull request or issue text is removed by the owner editing it on
  GitHub. A hit only in history (old file contents or commit messages) can be removed only as in
  SCAN-1, and that is the owner's decision. The same pass lists the distinct author and committer
  emails in the mirror for the owner, since some commits were merged in from another project.
- **SCAN-2a** Every tracked file that was copied from another project, rather than written for this
  one, and that carries its own license is listed. For each one, the owner chooses whether its
  upstream license is committed beside it or the file stops being tracked, so the root MIT `LICENSE`
  doesn't claim to cover it. (Nothing under `.claude/` is tracked today, because the agent skills
  are listed in `.git/info/exclude`, so this list may well be empty.)
- **SCAN-3** The results of SCAN-1, SCAN-2 and SCAN-2a are written up for the owner outside the
  tracked tree: under `yak-reports/2026-11-10-go-public-npm/` in the git common directory (the
  folder `git rev-parse --git-common-dir` prints, `.git/` in the main checkout). Git never tracks
  files there. The write-up is never committed and never put in a pull request, since it repeats the
  private names. This branch's pull request does not merge
  (LAUNCH-2) until the name search of SCAN-2 has been run again on the branch's final commits (the
  DOC-1 fixes, the plan, later commit messages) and the owner has read the write-up, every real secret is revoked, every hit the
  owner chose to remove is gone, and every SCAN-2a file has its license or is no longer tracked.

### Launch

The launch is a checklist the owner runs, written in the repository at a path left to the builder,
in this order. (The order is the session's call. It makes sure nothing points at a package that
isn't there, and no release reaches CI's publish step before CI can publish.)

- **LAUNCH-1** biome-config is published on npmjs. Only then are PKG-5 and the CI checks on this
  branch's pull request able to pass.
- **LAUNCH-2** Once SCAN-3 is done, this branch's pull request is green and merged.
  release-please then opens a release pull request for the next minor version (VER-1).
- **LAUNCH-3** The release pull request is merged with `NPM_PUBLISH` unset, so CI creates the tag
  (named `eslint-config-v<version>`, as the existing tags are) and the GitHub release, and skips the
  publish (REL-4). The owner, who is a member of the `dabay6` organization on npmjs with publish
  rights and two-factor authentication on, then checks out that tag, runs `npm ci` and
  `npm run check:dist`, logs in to npmjs and runs `npm publish --dry-run`. The dry run must say it is
  publishing to `https://registry.npmjs.org/`, as `@dabay6/eslint-config` at the release's version
  and with public access, and its file list must contain only `dist/` and the files npm always
  includes (`package.json`, `README.md`, `LICENSE`). If it names another registry, the owner removes the `@dabay6` line
  from their user `.npmrc` (and puts it back afterwards if other projects need it), then runs the
  dry run again. Then the owner runs `npm publish`, which builds through `prepack` (PKG-3a).
- **LAUNCH-4** The repository is made public, straight after LAUNCH-3. Until then, the npm page's
  homepage, bugs and repository links don't open for strangers, and that short window is accepted. The owner turns on GitHub Pages (source: GitHub
  Actions) and runs the `pages` workflow by hand for the first deploy.
- **LAUNCH-5** When the next release pull request is open and ready to merge (release-please opens
  one after the next `feat` or `fix` commit reaches `main`), the owner adds a trusted publisher for
  `@dabay6/eslint-config` on npmjs (the package's Settings, trusted publisher: GitHub Actions,
  repository `dabay6/eslint-config`, workflow `release.yml`). The owner sets the repository variable
  `NPM_PUBLISH` to `true`, then merges that release pull request. This happens within two days of
  adding the trusted publisher, because npm expires a new trusted-publisher configuration that hasn't
  published in that time. If it expires, the owner adds it again.
- **LAUNCH-6** That release publishes through CI with provenance, and its npm page shows the
  provenance badge. The owner then sets the package's publishing access on npmjs to require
  two-factor authentication and disallow tokens. That setting blocks token publishing only, and
  trusted publishing keeps working.
- **LAUNCH-7** The builder finds out whether GitHub Packages supports `npm deprecate`, and writes the
  answer into the checklist. If it does, the owner deprecates the `@dabay6/eslint-config` versions
  there with a message pointing to npmjs. If it doesn't, this step says so and is skipped. Nothing on GitHub Packages is deleted (the owner's decision).

## Alternatives considered

- **Keep the registry on GitHub Packages and only make the repository public.** Rejected: strangers
  would still need a GitHub token to install, which defeats the point.
- **Do the prep on this branch but switch the registry on launch day in a separate change.** Rejected
  by the owner, who wants merging this branch to be the launch, timed with biome-config's.
- **First publish from CI with a temporary npm token secret.** It would have kept CI as the only
  publisher. Rejected by the owner: setting up a secret only to replace it straight away is
  pointless.
- **Hand-publish the current version (9.4.0) from `main`.** Rejected: that number already
  names a different tarball on GitHub Packages (licensed `UNLICENSED`, without the newer commits), so
  one version would mean two things.
- **Let CI's publish step fail on the first release instead of adding `NPM_PUBLISH`.** Rejected: a
  red release run would be the expected outcome of every launch, and the failed run is easy to
  mistake for a real problem. The variable is one line and doubles as an off switch.
- **Delete the GitHub Packages versions.** Rejected by the owner: existing lock files still resolve
  them.
- **Publish a fresh repository with no history.** It would remove any risk from old commits.
  Rejected as the default, because it loses the history and breaks the commit and pull request links
  in `CHANGELOG.md`, and the owner knows of nothing sensitive. It stays the fallback if SCAN-1 or
  SCAN-2 finds something in history that has to go (the session's call).
- **Hand-review the history instead of scanning it.** Rejected: it doesn't cover thousands of lines
  of history reliably, and gitleaks does.

## Risks

- **biome-config isn't on npm when this pull request is ready.** `npm ci` fails and the branch can't
  go green. Handled by LAUNCH-1. The two launches are ordered, and this pull request waits.
- **The hand publish goes to the wrong registry or ships a stale build.** A user-level `.npmrc` that
  maps `@dabay6` could send it to GitHub Packages. With no `prepack` script, an old local `dist`
  would ship. Handled by LAUNCH-3 and PKG-3a: the publish is from a checkout of the release tag, a
  dry run confirms the registry, name, version and files first, and `prepack` builds before packing. The first version has no
  provenance. That is accepted, because every later release has it (REL-3).
- **A release pull request merges before the trusted publisher exists.** With `NPM_PUBLISH` unset,
  the publish job is skipped (REL-4), so nothing fails. That version just isn't on npm until the owner
  publishes it by hand the same way.
- **The trusted-publisher configuration expires.** npm expires a new configuration that hasn't
  published within two days. Handled by LAUNCH-5: it is added only when a release pull request is
  ready to merge, and added again if it expires.
- **Existing projects silently stop getting updates.** Any project with
  `@dabay6:registry=https://npm.pkg.github.com` keeps resolving from GitHub Packages and never sees
  the npm releases. Every active dabay6 TypeScript project uses this package (owner). Handled by
  LAUNCH-7 where GitHub Packages allows it. Moving those projects over is a non-goal here.
- **Something private goes public with the history.** Making the repository public exposes every
  commit, author email, spec, plan, pull request and Actions log, including commits merged in from
  another project (see `ci.yml`'s commitlint comment). The owner knows of nothing sensitive. Files,
  history, commit messages, pull requests and issues are handled by SCAN-1 to SCAN-3 before this
  branch merges, and author emails are listed for the owner (SCAN-2). Actions logs aren't scanned,
  and that is accepted (the session's call), because GitHub masks secrets in them.
- **The npm CLI on the runner is too old for trusted publishing.** Handled by REL-2.
- **The first CI publish fails after the tag and GitHub release exist** (a trusted-publisher setting
  that doesn't match, or an expired one). The version is tagged but not on npm. The checklist says to
  fix the setting on npmjs and re-run the failed `publish` job from the Actions tab. If that can't be
  done in time, the owner publishes that tag by hand as in LAUNCH-3.
- **npm's behavior is not what this spec assumes.** The launch order rests on these points, taken
  from npm's documentation and community write-ups on 2026-12-05, not tested here:
  - a trusted publisher can only be added to a package that already exists on npm (community
    sources; npm's own page implies it);
  - trusted publishing needs npm CLI 11.5.1 or later;
  - provenance is generated automatically, and only for public repositories;
  - a new trusted-publisher configuration that hasn't published within two days expires;
  - "require two-factor authentication and disallow tokens" leaves trusted publishing working.

  Sources: <https://docs.npmjs.com/trusted-publishers>,
  <https://docs.npmjs.com/cli/v11/commands/npm-trust>,
  <https://docs.npmjs.com/generating-provenance-statements>. The builder checks each point against
  npm's current documentation while planning, and the checklist follows what it finds. If the first
  point turns out to be wrong, the hand publish (LAUNCH-3) and REL-4 can stay anyway: they still work,
  and only become optional.

## Left to the builder

- How REL-2 gets npm 11.5.1 or later (upgrading npm in the job, or another Node version).
- Where the launch checklist lives and how it's worded, as long as it has the steps and order of
  LAUNCH-1 to LAUNCH-7.
- How the gitleaks scan runs (installed tool, container or action) and how the SCAN-2 search is
  done. The list of private names comes from the owner.
- The exact rewording of the DOC-1 and DOC-2 sentences.
- Whether the `release.yml` comments are rewritten or removed.

## Amendments

### 2026-12-10: Remove what is left of the external repo-sync tool

<!-- cspell:words fallowrc -->

**Background.** One of the owner's private projects is a repo-sync tool that, until now, wrote
files into this repository: the marked, do-not-edit `.gitignore` block and
`.github/copilot-instructions.md` that DOC-1 names, plus `.fallowrc.json`. DOC-1 assumed the tool
would keep managing its block. During execution the owner instead had the Copilot file deleted and
the `.gitignore` block cut down by hand, so no markers are left. The plan's code review (finding F1)
then found that the hand-cut block no longer matched DOC-1. The owner answered that everything the
tool added goes. The tool's name stays out of this
section, as DOC-1 requires.

Fallow is the static analysis tool (unused code, duplication) that the owner's assistant tooling
runs on demand. No `package.json` script or CI job runs it.

- **SYNC-1** The tracked `.fallowrc.json` is deleted. The tool wrote it, and it extends
  `./.fallow/base.jsonc`, which was never in the repository, so the file is broken for anyone who
  clones it. The owner's own fallow setup writes neither file (the owner's words), and with none,
  fallow runs on its defaults. The `fallow-ignore` comments in `__tests__/fixtures/` stay, because
  they are fallow's own syntax, not the tool's.
- **SYNC-2** `.gitignore`'s local section becomes the single entry `.claude/settings.local.json`,
  which Claude Code writes in any checkout (the session's call), under the comment
  `# Local Claude Code settings, never committed.` `.mcp.json`, `.codegraph/` and `graphify-out/`
  come out, because their files are deleted (the owner's decision, made after both the simplicity
  reader and the critic raised the risk below). `.claude/skills/stitch/`, a local skill folder the
  owner keeps, isn't added: each of the owner's clones ignores it through its own
  `.git/info/exclude`, which git reads but never commits.
- **SYNC-3** DOC-1's sentence about the marked `.gitignore` blocks being regenerated by their tool no
  longer applies, and DOC-1's text isn't edited (an approved spec isn't rewritten; this section
  overrides it). No tool-managed block or Copilot file remains, so the plan's Task 7 check that asks
  the owner to change them in the tool is met by this amendment.
- **SYNC-4** Nothing else on the branch changes. Files that exist only on the owner's machines aren't
  part of the branch: the tool's skill folders, `.mcp.json`, `.fallow/` and its uncommitted output
  were deleted on this machine. Doing the same on the other machine isn't a precondition for the
  merge.

**Alternatives considered.** Keeping `.mcp.json`, `.codegraph/` and `graphify-out/` in `.gitignore`:
none is a private name, and it would protect every clone. The owner chose not to, because the files
are gone. Replacing `.fallowrc.json` with a standalone fallow config: nothing in the repository runs
fallow, so a config would serve no one.

**Risks.**

- If a tool writes `.mcp.json`, `.codegraph/` or `graphify-out/` again, nothing in `.gitignore`
  stops them being committed, and `.mcp.json` can hold API tokens. The mitigation is the owner's
  call above, the pre-merge review of the diff, and SCAN-1's gitleaks run on each later scan.
- The sync tool could write its files back. Taking this repository out of the tool's configuration
  is the owner's step, outside this branch; until then, a returning file shows up as a change in
  `git status`.
- Fallow on its defaults may flag fixtures it ignored before. No check fails on that, because
  nothing in CI runs fallow.
