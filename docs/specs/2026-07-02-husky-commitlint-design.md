# husky + commitlint — design

- **Date:** 2026-07-02
- **Repo:** `HSP-Direct-LLC/eslint-config`
- **Issue:** #10 — Adopt husky + commitlint (mirror the clients project)
- **Status:** implemented
- **Version impact:** tooling/CI only (no package runtime change). Lands as `chore`/`ci` commits → no release-please version bump.

## Problem

The repo uses **release-please**, which derives version bumps and the changelog
from conventional-commit prefixes. Nothing enforces the commit-message format at
commit time, so a malformed message can silently corrupt a release. Mirror the
`clients` project's husky + commitlint setup (adapted to npm) to lint commit
messages via a git `commit-msg` hook, plus a CI check so bypasses are still
caught.

## Decisions (from brainstorm)

- **Include cspell rules.** cspell is already configured in this repo
  (`cspell.json` + `.cspell/hsp-enterprise.txt`), so the `cspell/*` commitlint
  rules (via `commitlint-plugin-cspell`) add no extra setup. Commit messages get
  spell-checked against the existing dictionary.
- **Add a CI commitlint job.** A `commitlint` job in `ci.yml` lints the PR's
  commit range and is wired into the aggregate `ci` gate, so contributors who
  bypass the local hook with `--no-verify` are caught before merge.
- **commit-msg only.** No pre-push hook (issue lists it as out of scope). CI
  already gates lint/typecheck/test on every PR, so a local pre-push would mostly
  duplicate it and slow every push.
- **npm, not pnpm.** The hook uses `npx --no-install commitlint --edit "$1"`, and
  devDeps are pinned to real resolved versions (no `catalog:`).

## Components

### 1. husky + `.husky/commit-msg`

- Add `husky` devDep and a `"prepare": "husky"` script to `package.json` (installs
  hooks on `npm install`).
- `.husky/commit-msg` (executable) contains:
  ```sh
  npx --no-install commitlint --edit "$1"
  ```
  (husky v9 hook format — no sourcing of `husky.sh` needed.)

### 2. `commitlint.config.mjs`

Mirrors the `clients` ruleset (adapted: no `catalog:`), at repo root:

```js
/** @type {import('@commitlint/types').UserConfig} */
const config = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    'commitlint-plugin-cspell',
    {
      rules: {
        /** Checks the commit header length excluding type and scope */
        'custom-header-max-length': ({ header }, when, value = 72) => {
          if (when === 'never') return [true];
          const withoutTypeScope = header.replace(/^\w+(\([^)]+\))?!?:\s*/, '');
          const valid = withoutTypeScope.length <= value;
          if (valid) return [true];
          return [false, `header length excluding type/scope must be <= ${value} characters (currently ${withoutTypeScope.length})`];
        },
      },
    },
  ],
  rules: {
    'cspell/body': [2, 'always'],
    'cspell/footer': [2, 'always'],
    'cspell/header': [2, 'always'],
    'cspell/scope': [2, 'always'],
    'cspell/subject': [2, 'always'],
    'cspell/type': [2, 'always'],
    'custom-header-max-length': [2, 'always', 72],
    'header-max-length': [0, 'always', 80],
    'scope-case': [2, 'always', 'kebab-case'],
    'subject-case': [2, 'never', ['pascal-case', 'upper-case']],
    'type-enum': [2, 'always', ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'chore', 'ci', 'build', 'revert']],
  },
};
export default config;
```

`header-max-length` is disabled (`0`) because `custom-header-max-length`
supersedes it (measures length excluding the type/scope prefix).

### 3. devDependencies (pinned to real versions)

`@commitlint/cli`, `@commitlint/config-conventional`, `@commitlint/types`,
`commitlint-plugin-cspell`, `husky`. Pin each to the version resolved at
implementation time (no `catalog:` — this repo is not a pnpm workspace).

### 4. CI commitlint job (`.github/workflows/ci.yml`)

Add a `commitlint` job and wire it into the aggregate `ci` job's `needs`:

- Steps: `actions/checkout@v4` with `fetch-depth: 0` (needed to see the commit
  range), `actions/setup-node@v4` (Node 22.x, `cache: npm`), `npm ci`.
- Lint step: on `pull_request`, run
  `npx commitlint --from ${{ github.event.pull_request.base.sha }} --to ${{ github.event.pull_request.head.sha }} --verbose`.
- **Push handling:** the job must **always run and exit 0 on `push`** events
  (not be skipped). The existing `ci` gate treats a *skipped* dependency as
  failure (`contains(needs.*.result, 'skipped')`), so a conditionally-skipped
  commitlint job would break pushes to `main`. Implement with a step guard: if
  the event is not a `pull_request`, echo a skip message and succeed.
- Add `commitlint` to `ci: needs: [build, typecheck, lint, test, commitlint]`.

Single Node version (22.x) is sufficient — commitlint behavior is not
Node-matrix-sensitive, unlike build/test.

## Verification

- **Config sanity (no real commits needed):**
  - `echo "feat(config): add a thing" | npx commitlint` → passes.
  - `echo "bad message" | npx commitlint` → fails (no type).
  - `echo "feat(BadScope): add a thing" | npx commitlint` → fails (`scope-case`).
  - `echo "feat: AddAThing" | npx commitlint` → fails (`subject-case`; forbids
    pascal-case/upper-case subjects — note title-case like `Add A Thing` is
    allowed).
- **Hook wiring:** after `npm install`, `.husky/commit-msg` exists and is
  executable; a malformed real commit is rejected, a conventional one passes.
- **Repo gate unaffected:** `npm run build && npm run typecheck && npm test && npm run lint`
  stays green. `.husky/` is already in the shared base config's `ignores`.
  `commitlint.config.mjs` is a root `.mjs` that the dogfood `eslint .` will lint
  (it is not in the shared ignores). Prefer to keep the config file **lint-clean**
  (its object keys are already alphabetical for `perfectionist/sort-objects`). If a
  rule genuinely conflicts with the config-file shape, add `commitlint.config.mjs`
  to the **repo's own** local ignores block in `eslint.config.mjs`
  (`{ ignores: ['dist/**', 'node_modules/**', 'commitlint.config.mjs'] }`) —
  **never** to `withBase`'s shared `ignores`, which would leak to every consumer.

## Out of scope

- pre-push hook / the `clients` monorepo `turbo` pre-push.
- Any change to package runtime code or exports.

## Acceptance

- `.husky/commit-msg` lints messages via commitlint on commit.
- `commitlint.config.mjs` matches the `clients` ruleset (conventional + kebab
  scope + subject-case + custom header length + cspell), adapted for npm.
- `prepare: husky` installs the hooks on `npm install`.
- The CI `commitlint` job lints PR commits and is part of the `ci` gate; pushes to
  `main` stay green.
- A deliberately malformed message is rejected; a conventional one passes.
