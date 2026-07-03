# husky + commitlint Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enforce conventional-commit messages (protecting release-please) via a husky `commit-msg` hook running commitlint, plus a CI commitlint job that catches hook bypasses.

**Architecture:** Add husky + commitlint devDeps and a `prepare: husky` script; a `commitlint.config.mjs` mirroring the `clients` ruleset (conventional + cspell + kebab scope + subject-case + custom header length); a `.husky/commit-msg` hook; and a `commitlint` CI job wired into the aggregate `ci` gate.

**Tech Stack:** husky v9, @commitlint/cli, @commitlint/config-conventional, commitlint-plugin-cspell, GitHub Actions, npm.

## Global Constraints

- **npm, not pnpm.** Hook command: `npx --no-install commitlint --edit "$1"`. Pin devDeps to exact versions (`npm install -D --save-exact …`), no `catalog:`.
- **cspell rules included** — this repo already has `cspell.json` + `.cspell/hsp-enterprise.txt`.
- **commit-msg only** — no pre-push hook.
- commitlint ruleset must match the spec's `commitlint.config.mjs` verbatim (conventional, `cspell/*` at `[2,'always']`, `custom-header-max-length [2,'always',72]`, `header-max-length [0,'always',80]`, `scope-case [2,'always','kebab-case']`, `subject-case [2,'never',['pascal-case','upper-case']]`, `type-enum` conventional list).
- CI `commitlint` job must **always run and exit 0 on `push`** (never be skipped) — the aggregate `ci` gate treats a skipped dependency as failure.
- Verify commands (repo root): `npm run build`, `npm run typecheck`, `npm test`, `npm run lint`.
- Conventional-commit messages for this work: `chore(husky): …`, `ci(commitlint): …`, `docs(specs): …`.

---

### Task 1: Add devDependencies and the `prepare` script

**Files:**
- Modify: `package.json` (scripts + devDependencies)
- Modify: `package-lock.json` (via install)

**Interfaces:**
- Consumes: nothing.
- Produces: `husky`, `@commitlint/cli`, `@commitlint/config-conventional`, `@commitlint/types`, `commitlint-plugin-cspell` in `devDependencies` (exact-pinned); a `"prepare": "husky"` script.

- [ ] **Step 1: Install the dev dependencies (exact-pinned)**

Run:
```bash
npm install -D --save-exact husky @commitlint/cli @commitlint/config-conventional @commitlint/types commitlint-plugin-cspell
```
Expected: installs succeed; `package.json` `devDependencies` gains the five packages with exact versions (no `^`).

- [ ] **Step 2: Add the `prepare` script**

Edit `package.json` `scripts` to add (alphabetical/adjacent to other scripts is fine; place after `lint:fix`):
```json
    "prepare": "husky"
```

- [ ] **Step 3: Verify**

Run: `node -e "const p=require('./package.json'); console.log(p.scripts.prepare); console.log(['husky','@commitlint/cli','@commitlint/config-conventional','@commitlint/types','commitlint-plugin-cspell'].every(d=>p.devDependencies[d] && !p.devDependencies[d].startsWith('^')))"`
Expected: prints `husky` then `true` (all five present and exact-pinned).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore(husky): add husky and commitlint dev dependencies"
```

---

### Task 2: Add `commitlint.config.mjs`

**Files:**
- Create: `commitlint.config.mjs`

**Interfaces:**
- Consumes: the commitlint packages from Task 1; the existing `cspell.json` + `.cspell/hsp-enterprise.txt`.
- Produces: a working commitlint config; `npx commitlint` lints a piped message.

- [ ] **Step 1: Create `commitlint.config.mjs`** with exactly this content:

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

- [ ] **Step 2: Verify a conventional message passes**

Run: `echo "feat(config): add a thing" | npx commitlint`
Expected: exits 0, no output (valid).

- [ ] **Step 3: Verify malformed messages fail**

Run each; each must exit non-zero with the relevant error:
```bash
echo "bad message" | npx commitlint            # fails: type-enum / subject
echo "feat(BadScope): add a thing" | npx commitlint   # fails: scope-case (kebab)
echo "feat: AddAThing" | npx commitlint        # fails: subject-case (pascal-case)
```
Expected: all three report a commitlint problem and exit non-zero.

Note: `subject-case [2,'never',['pascal-case','upper-case']]` forbids only
pascal-case (`AddAThing`) and upper-case (`ADD A THING`) subjects — it does NOT
forbid title-case (`Add A Thing`), which is allowed. Use a pascal- or upper-case
subject to exercise this rule.

- [ ] **Step 4: Commit**

```bash
git add commitlint.config.mjs
git commit -m "chore(commitlint): add commitlint config mirroring clients ruleset"
```

---

### Task 3: Add the husky `commit-msg` hook

**Files:**
- Create: `.husky/commit-msg`

**Interfaces:**
- Consumes: `prepare: husky` (Task 1), `commitlint.config.mjs` (Task 2).
- Produces: a `commit-msg` git hook that runs commitlint on every commit.

- [ ] **Step 1: Initialize husky (sets git `core.hooksPath` to `.husky`)**

Run: `npx husky`
Expected: creates/prepares the `.husky/` directory; `git config core.hooksPath` returns `.husky`. (If `npx husky init` was used instead and it generated a sample `.husky/pre-commit`, delete that sample file — this repo wants only `commit-msg`.)

- [ ] **Step 2: Create `.husky/commit-msg`** with exactly this content (husky v9 format — no `husky.sh` sourcing):

```sh
npx --no-install commitlint --edit "$1"
```

- [ ] **Step 3: Ensure the hook is executable**

Run: `git update-index --chmod=+x .husky/commit-msg 2>/dev/null; chmod +x .husky/commit-msg 2>/dev/null; true`
Expected: no error (on Windows the chmod may no-op; git tracks the exec bit via `update-index`).

- [ ] **Step 4: Verify the hook rejects a bad message and accepts a good one**

Run (this exercises the actual hook path without leaving a commit on a bad message):
```bash
git commit --allow-empty -m "not a valid message" 2>&1 | tail -5 || echo "REJECTED (expected)"
git commit --allow-empty -m "chore(husky): verify commit-msg hook" && echo "ACCEPTED (expected)"
```
Expected: first commit is REJECTED by the hook (commitlint error shown); second is ACCEPTED. Then remove the verification commit so it doesn't ship:
```bash
git reset --soft HEAD~1
```
(Leaves the empty verification commit undone; the `.husky/commit-msg` file remains staged/working.)

- [ ] **Step 5: Commit**

```bash
git add .husky/commit-msg
git commit -m "chore(husky): add commit-msg hook running commitlint"
```

---

### Task 4: Add the CI commitlint job

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: commitlint config + deps.
- Produces: a `commitlint` CI job that lints PR commit ranges; added to the `ci` aggregate `needs`.

- [ ] **Step 1: Add the `commitlint` job** to `.github/workflows/ci.yml` (place it among the other jobs, before the aggregate `ci` job):

```yaml
  commitlint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 22.x
          cache: npm
      - run: npm ci
      # On PRs, lint the whole PR commit range. On push (e.g. to main) there is
      # no PR range — succeed without linting so the aggregate `ci` gate (which
      # treats a skipped job as failure) stays green.
      - name: commitlint
        run: |
          if [ "${{ github.event_name }}" = "pull_request" ]; then
            npx commitlint --from "${{ github.event.pull_request.base.sha }}" --to "${{ github.event.pull_request.head.sha }}" --verbose
          else
            echo "Not a pull_request event; skipping commit-range lint."
          fi
```

- [ ] **Step 2: Wire it into the aggregate `ci` job's `needs`**

Change the `ci` job's `needs` line from:
```yaml
    needs: [build, typecheck, lint, test]
```
to:
```yaml
    needs: [build, typecheck, lint, test, commitlint]
```

- [ ] **Step 3: Verify YAML validity**

Run: `node -e "const fs=require('fs'); const s=fs.readFileSync('.github/workflows/ci.yml','utf8'); if(!/^\s{2}commitlint:/m.test(s)) throw new Error('commitlint job missing'); if(!/needs: \[build, typecheck, lint, test, commitlint\]/.test(s)) throw new Error('ci needs not updated'); console.log('ci.yml wiring OK')"`
Expected: prints `ci.yml wiring OK`.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci(commitlint): lint PR commit messages and gate on it"
```

---

### Task 5: Full gate + spec status

**Files:**
- Modify: `docs/specs/2026-07-02-husky-commitlint-design.md` (flip `Status:` to `implemented`)
- Possibly modify: `eslint.config.mjs` (only if `commitlint.config.mjs` doesn't lint clean — see below)

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces: green full gate; documented spec status.

- [ ] **Step 1: Run the full gate**

Run: `npm run build && npm run typecheck && npm test && npm run lint`
Expected: all green. In particular `npm run lint` (dogfood `biome check . && eslint .`) must pass on the new `commitlint.config.mjs`.

If `eslint .` flags `commitlint.config.mjs`: prefer to make it lint-clean (its object keys are already alphabetical). Only if a rule genuinely conflicts with the config-file shape, add it to the **repo's own** local ignores block in `eslint.config.mjs`:
```js
  { ignores: ['dist/**', 'node_modules/**', 'commitlint.config.mjs'] },
```
Do **not** touch `withBase`'s shared `ignores` (that leaks to consumers). Re-run `npm run lint` after any change.

- [ ] **Step 2: Flip the spec status**

In `docs/specs/2026-07-02-husky-commitlint-design.md`, change `- **Status:** approved (pre-implementation)` to `- **Status:** implemented`.

- [ ] **Step 3: Commit**

```bash
git add docs/specs/2026-07-02-husky-commitlint-design.md eslint.config.mjs
git commit -m "docs(specs): mark husky + commitlint spec implemented"
```
(If `eslint.config.mjs` was not changed, omit it from the `git add`.)

---

## Self-Review

**Spec coverage:**
- husky + `prepare` + devDeps → Task 1. ✓
- `.husky/commit-msg` with npx commitlint → Task 3. ✓
- `commitlint.config.mjs` (clients ruleset + cspell) → Task 2. ✓
- CI commitlint job + `ci` gate wiring + push-safe → Task 4. ✓
- Verification (echo pipes pass/fail; hook rejects/accepts; repo gate) → Tasks 2, 3, 5. ✓
- Dogfood lint of `commitlint.config.mjs`, local-ignore fallback (not shared) → Task 5. ✓
- Out of scope (pre-push, runtime code) → respected. ✓

**Placeholder scan:** No TBD/TODO; every code/config step shows complete content. The Task 5 lint fallback points at a concrete anchor (`eslint.config.mjs` local ignores) with exact code. ✓

**Type/name consistency:** hook command, config filename (`commitlint.config.mjs`), job name (`commitlint`), and the `needs` array are consistent across Tasks 1–5 and match the Global Constraints. ✓
