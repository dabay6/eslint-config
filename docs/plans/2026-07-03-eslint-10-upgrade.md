# ESLint 10 upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the package to ESLint 10 — widening the peer to support eslint 9+10 if every plugin has a compatible release, else hard-moving to eslint 10 as a major — with the full gate green on eslint 10 and (widen path) an eslint-9 smoke job.

**Architecture:** An investigation gate (Task 1) inspects every eslint-related dependency's peer range and picks the path. Later tasks bump deps, fix any eslint-10 flat-config/RuleTester API changes, add the eslint-9 smoke job (widen path), and verify.

**Tech Stack:** ESLint 10, typescript-eslint, the HSP plugin set, GitHub Actions, npm, Vitest.

## Global Constraints

- Design doc: `docs/specs/2026-07-03-eslint-10-upgrade-design.md` (authoritative).

### DECISION (Task 1 outcome — RESOLVED)

Task 1 (`docs/research/2026-07-03-eslint-10-compat.md`) determined **PATH = hard-move** (widen infeasible). Concrete resolutions for Tasks 2–5:

- **PATH = hard-move → major (2.0.0).** Peer `eslint: ">=10 <11"`; eslint-9 smoke job (Task 4) **OMITTED/SKIPPED**. Use a `BREAKING CHANGE:` footer so release-please cuts a major.
- **eslint devDep + peer target:** `eslint@10.6.0`. `engines.node >=22.18.0` is unchanged (satisfies eslint 10's `^22.13.0`).
- **Straight bumps (exact-pin):** `@eslint/js@10.0.1`, `typescript-eslint@8.62.1`, `@typescript-eslint/parser@8.62.1`, `@typescript-eslint/utils@8.62.1`, `eslint-plugin-perfectionist@5.9.1`, `eslint-plugin-unicorn@70.0.0`, `@stylistic/eslint-plugin@5.10.0`, `eslint-import-resolver-typescript@4.4.5`, `eslint-plugin-react-refresh@0.5.3`, `eslint-plugin-testing-library@7.16.2`, `globals@17.7.0`.
- **`eslint-plugin-import` → `eslint-plugin-import-x@4.17.1` (MIGRATION).** The original never supports eslint 10; the fork is API-compatible. Replace the dependency, update the import in `src/base.ts` (`import pluginImport from 'eslint-plugin-import'` → `import pluginImportX from 'eslint-plugin-import-x'`) and in `src/typescript.ts` (`pluginImport.flatConfigs.typescript`), and re-point the rule namespace: import-x exposes the same rules under the `import-x/` prefix and `flatConfigs.recommended`/`.typescript`. Any `import/*` rule names the config sets (e.g. `import/no-unresolved`, `import/newline-after-import`, `import/no-relative-packages`, `import/no-duplicates`) must move to the `import-x/*` prefix. Verify every `import/`-prefixed rule and setting is migrated.
- **`eslint-plugin-jest-dom` — DROPPED.** No eslint-10 release exists (upstream support merged Feb 2026 but unpublished ~5 months; no viable fork/alternative). Remove the `eslint-plugin-jest-dom` dependency and the `hsp/jest-dom-tests-only` block from `src/react.ts` (and its `pluginJestDom` import). File a follow-up issue to re-add it when the eslint-10 version publishes to npm. Do NOT reimplement its rules here.
- **`eslint-plugin-tailwindcss` — KEEP at `3.18.3` (do NOT bump to 4.0.6).** 3.18.3 declares no `eslint` peer (so it's fine on eslint 10) and supports `tailwindcss ^3.4 || ^4`; bumping to 4.0.6 would force `tailwindcss ^4` on consumers (needless breaking change). Verify it works under eslint 10 in the Task 3 gate; only if it genuinely breaks at runtime, revisit.

- **Path decision** was made in Task 1 and RECORDED (above). All later tasks read that decision.
  - Widen (NOT taken): peer `eslint: ">=9.39.4 <11"`, plugins pinned to 9+10-compatible versions, release **minor**, eslint-9 smoke job INCLUDED.
  - Hard-move (TAKEN): peer to eslint 10 (`>=10 <11`), plugins at chosen versions above, release **major (2.0.0)**, eslint-9 smoke job OMITTED.
- devDeps/deps **exact-pinned** (no `^`), matching repo convention.
- Bump the `eslint` devDep to latest 10.x regardless of path.
- Verify eslint 10's `engines.node` vs the repo's `engines.node >=22.18.0`; raise the floor only if eslint 10 requires higher.
- Verify commands: `npm run build`, `npm run typecheck`, `npm test`, `npm run lint`.
- Conventional commits (commit-msg hook active): widen → `feat(deps): …`; hard-move → include a `BREAKING CHANGE:` footer so release-please cuts a major.
- Do not change rule behavior beyond what eslint 10 / the bumped plugins force.

---

### Task 1: Investigation gate — pick the path

**Files:**
- Create: `docs/research/2026-07-03-eslint-10-compat.md` (the compatibility table + decision).

**Interfaces:**
- Produces: a recorded PATH decision (`widen` | `hard-move`) + the target version for every dependency, consumed by Tasks 2–5.

- [ ] **Step 1: Record eslint 10 latest + its Node floor**

Run:
```bash
npm view eslint@latest version engines
npm view eslint dist-tags --json
```
Capture the latest 10.x version and `engines.node`.

- [ ] **Step 2: For each dependency, capture latest version + eslint peer range**

Run (one per package; capture `version` and `peerDependencies.eslint`):
```bash
for p in @eslint/js typescript-eslint @typescript-eslint/parser @typescript-eslint/utils \
         eslint-plugin-perfectionist eslint-plugin-unicorn @stylistic/eslint-plugin \
         eslint-plugin-import eslint-import-resolver-typescript eslint-plugin-react-refresh \
         eslint-plugin-jest-dom eslint-plugin-testing-library eslint-plugin-tailwindcss globals; do
  echo "=== $p ==="; npm view "$p@latest" version peerDependencies.eslint;
done
```
If a package's latest does NOT admit eslint 10, also probe recent versions
(`npm view "$p" versions --json` and check a few) to find the newest that admits
both 9 and 10, or the newest admitting 10 at all.

- [ ] **Step 3: Build the compatibility table and decide**

Write `docs/research/2026-07-03-eslint-10-compat.md` with a row per dependency:
`name | chosen version | eslint peer range | admits 9? | admits 10?`. Then:
- If a mutually-consistent set exists where every dependency admits **both** 9
  and 10 → **PATH = widen**.
- Else → **PATH = hard-move**, and record the specific dependency (and its peer
  range) that has no 9+10 release.

Record the final `PATH`, the per-dependency target versions, the eslint devDep
target (latest 10.x), and the resolved `engines.node` decision.

- [ ] **Step 4: Commit**

```bash
git add docs/research/2026-07-03-eslint-10-compat.md
git commit -m "docs(research): eslint 10 dependency compatibility matrix and path decision"
```

---

### Task 2: Bump dependencies per the decided path

**Files:**
- Modify: `package.json` (peer + deps + devDeps + maybe `engines`), `package-lock.json`.

**Interfaces:**
- Consumes: Task 1's PATH + target versions.
- Produces: an installed dependency set on eslint 10.

- [ ] **Step 1: Set the eslint peer per PATH**

In `package.json` `peerDependencies`:
- widen: `"eslint": ">=9.39.4 <11"`
- hard-move: `"eslint": ">=10 <11"` (use the exact form recorded in Task 1)

- [ ] **Step 2: Bump deps + devDeps to the Task-1 target versions (exact-pinned)**

Install the recorded versions exactly, e.g.:
```bash
npm install --save-exact eslint@<10.x> --save-dev
npm install --save-exact <each dependency>@<target> --save-dev   # deps stay in dependencies; use the right flag per current section
```
Preserve each package's current section (`dependencies` vs `devDependencies`).
Confirm no `^`/`~` crept in.

- [ ] **Step 3: Node floor**

If Task 1 found eslint 10 needs Node > 22.18.0, set `package.json`
`engines.node` accordingly; otherwise leave `>=22.18.0`.

- [ ] **Step 4: Install clean and verify resolution**

Run: `npm install` (or `rm -rf node_modules package-lock.json && npm install` if peer conflicts) and confirm no unmet-peer errors for eslint.
Expected: clean install; `npm ls eslint` shows the eslint 10.x devDep.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json
git commit -m "feat(deps): move eslint peer + plugins to eslint 10"
```
(If PATH = hard-move, use a body with `BREAKING CHANGE: drop eslint 9 support; peer is now eslint 10.` so release-please cuts a major.)

---

### Task 3: Build/typecheck/test/lint on eslint 10 and fix API changes

**Files:**
- Modify: whichever of `src/base.ts`, `src/typescript.ts`, `src/react.ts`, `src/tailwind.ts`, the rule files, or the test shims eslint 10 / the bumped plugins require.

**Interfaces:**
- Consumes: the eslint-10 dependency set (Task 2).
- Produces: a green full gate on eslint 10.

- [ ] **Step 1: Run the full gate and capture failures**

Run: `npm run build && npm run typecheck && npm test && npm run lint`
Record every failure.

- [ ] **Step 2: Fix `RuleTester`/flat-config API changes**

Address failures with minimal, behavior-preserving fixes. Likely spots:
- The custom-rule test shim (`RuleTester.describe/it/afterAll`, `itOnly`) if
  eslint 10 changed `RuleTester`'s static hooks.
- typescript-eslint `FlatConfig` types / `tseslint.config()` signature.
- `perfectionist`/`import`/`stylistic` option-shape changes flagged by typecheck
  or lint.
Do NOT change rule semantics unless eslint 10 removed/renamed a rule; if so,
record it in the compat doc.

- [ ] **Step 3: Re-run the full gate until green**

Run: `npm run build && npm run typecheck && npm test && npm run lint`
Expected: all green on eslint 10.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "fix(config): adapt to eslint 10 flat-config/RuleTester changes"
```
(Skip this commit if Step 1 was green with no changes needed — note that in the report.)

---

### Task 4: eslint-9 smoke CI job (widen path only)

**Files:**
- Modify: `.github/workflows/ci.yml`.

**Interfaces:**
- Consumes: PATH from Task 1.
- Produces (widen path): a `eslint9-smoke` CI job proving the config + rules work under eslint 9, wired into the `ci` gate.

- [ ] **Step 1 (widen path only): Add the smoke job**

Add to `ci.yml` (before the aggregate `ci` job):
```yaml
  eslint9-smoke:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22.x
          cache: npm
      - run: npm ci
      # Prove the widened peer really supports eslint 9: install eslint 9 over the
      # eslint 10 devDep, then run the config smoke tests + RuleTester suites.
      - run: npm install --no-save eslint@9.39.4
      - run: npm run build
      - run: npx vitest run
```

- [ ] **Step 2 (widen path only): Wire into the `ci` gate**

Add `eslint9-smoke` to the aggregate `ci` job's `needs` array.

- [ ] **Step 3: Verify YAML**

Run: `node -e "const s=require('fs').readFileSync('.github/workflows/ci.yml','utf8'); if(!/eslint9-smoke/.test(s)) throw new Error('missing'); console.log('ok')"`
Expected: `ok` (widen path). On hard-move, SKIP this task entirely and note it in the report.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add eslint 9 smoke job to verify the widened peer range"
```

---

### Task 5: Full gate + docs + release + spec status

**Files:**
- Modify: `README.md` (peer/version note), `docs/specs/2026-07-03-eslint-10-upgrade-design.md` (status), possibly `package.json` keywords.

- [ ] **Step 1: Final full gate** — `npm run build && npm run typecheck && npm test && npm run lint` (green). On widen path, also locally sanity-check eslint 9: `npm install --no-save eslint@9.39.4 && npm run build && npx vitest run` (green), then restore eslint 10 (`npm install`).

- [ ] **Step 2: README** — update any stated eslint version/peer expectation (the install snippet `npm i -D @hsp-direct-llc/eslint-config eslint`), noting eslint 10 support (and, widen path, that eslint 9 still works).

- [ ] **Step 3: Spec status** — flip `docs/specs/2026-07-03-eslint-10-upgrade-design.md` `Status:` to `implemented` and record the chosen PATH + resulting release type.

- [ ] **Step 4: Commit**

```bash
git add README.md docs/specs/2026-07-03-eslint-10-upgrade-design.md package.json
git commit -m "docs(deps): document eslint 10 support and mark spec implemented"
```

---

## Self-Review

**Spec coverage:**
- Investigation gate + path decision → Task 1. ✓
- Peer strategy (widen/hard-move) + exact-pinned bumps + node floor → Task 2. ✓
- Fix eslint-10 flat-config/RuleTester API changes; full gate → Task 3. ✓
- eslint-9 smoke job (widen path) wired into `ci` → Task 4. ✓
- README + release type + spec status → Task 5. ✓
- Out-of-scope (consumer repos, rule-behavior changes) → respected. ✓

**Placeholder scan:** Version numbers are intentionally resolved in Task 1 (this is an investigation-driven upgrade); every task gives concrete commands and criteria rather than vague directives. The only conditional content (widen vs hard-move) is explicitly gated on Task 1's recorded decision.

**Consistency:** PATH values (`widen`/`hard-move`), the peer strings, the `eslint9-smoke` job name, and the release-type mapping are consistent across Tasks 1–5 and the Global Constraints.
