# Update to ESLint 10 — design

- **Date:** 2026-07-03
- **Repo:** `dabay6/eslint-config`
- **Issue:** #7 — Update to the latest ESLint (10.x) + bump plugins
- **Status:** implemented (PATH = hard-move, major 2.0.0)
- **Version impact:** depends on the investigation gate — **minor** if the peer widens to support 9+10, **major (2.0.0)** if a hard-move to eslint 10 is forced. release-please derives this from the commit type (`feat` vs `feat!`).

## Problem

The package pins `eslint@9.39.4` (peer, exact) and its plugins to eslint-9-era
versions. hsp-dev-os had already moved to `eslint@10.4.0` and had to **downgrade
to 9.39.4** to adopt this package. To let consumers stay current, bring the
package up to the latest ESLint (10.x) and bump the plugin set to their
eslint-10-compatible releases.

## Decision: widen if feasible, else major

Chosen strategy (from brainstorm): **attempt to widen the eslint peer to support
both 9 and 10; fall back to a hard-move (major) only if a required plugin has no
release supporting both.**

**Outcome (Task 1, resolved):** widen was **infeasible** → **PATH = hard-move,
major 2.0.0** (target `eslint@10.6.0`). Two dependencies have no eslint-10
release: `eslint-plugin-import` (migrate to the maintained fork
`eslint-plugin-import-x@4.17.1`) and `eslint-plugin-jest-dom` (upstream eslint-10
support merged Feb 2026 but unpublished ~5 months, no viable alternative → **drop
now, re-add via a follow-up issue when it publishes**; not reimplemented here).
`eslint-plugin-tailwindcss` stays at `3.18.3` (no eslint peer; avoids a needless
`tailwindcss ^4` breaking bump). See `docs/research/2026-07-03-eslint-10-compat.md`
and the implementation plan's DECISION block for exact versions.

- **Widen path (preferred):** peer `eslint: ">=9.39.4 <11"`; every plugin pinned
  to a version whose own eslint peer admits both 9 and 10. Non-breaking →
  **minor** release. clients/dabay6-tasks stay on eslint 9; hsp-dev-os uses 10; mixed
  versions resolve.
- **Hard-move fallback:** if any required plugin lacks a 9+10 release, set the
  peer to eslint 10 (`^10` or `>=10 <11`), bump all plugins to latest, and cut a
  **major (2.0.0)**. The implementation MUST record *which* plugin forced the
  fallback in the plan/PR.

## Components / work

### 1. Investigation gate (first, decides the path)

For each eslint-related dependency, record its latest version and its declared
**eslint peer range**, and whether a mutually-compatible set exists that admits
both eslint 9 and 10:

- `@eslint/js`, `typescript-eslint`, `@typescript-eslint/parser`,
  `@typescript-eslint/utils` (devDep)
- `eslint-plugin-perfectionist`, `eslint-plugin-unicorn`,
  `@stylistic/eslint-plugin`
- `eslint-plugin-import`, `eslint-import-resolver-typescript`
- `eslint-plugin-react-refresh`, `eslint-plugin-jest-dom`,
  `eslint-plugin-testing-library`
- `eslint-plugin-tailwindcss`
- `globals`

Output: a compatibility table and the branch decision (widen vs hard-move).

### 2. Dependency bumps

- Bump the `eslint` **devDep** to the latest 10.x regardless of path (the repo
  builds/tests/dogfoods against 10).
- Set the **peer** per the chosen path.
- Bump each plugin to the chosen version, **exact-pinned** (repo convention).
- **Node floor:** verify eslint 10's `engines.node` against the repo's current
  `engines.node >=22.18.0` (added in #10). If eslint 10 requires a higher floor,
  raise `engines.node` to match; otherwise leave it.

### 3. Fix any flat-config / API changes on eslint 10

Re-run and fix, watching specifically:

- **`RuleTester`** (from `eslint`) — the custom rules' test suites depend on it;
  verify the API/shim (`RuleTester.describe/it/afterAll`) still works on 10.
- Flat-config defaults and any removed eslintrc affordances (our config is already
  flat, so low risk).
- typescript-eslint `FlatConfig` types and `tseslint.config()` (still used with
  the standing deprecation comment).
- The `import/no-unresolved` + resolver settings and `perfectionist` options,
  in case option shapes changed.

### 4. Verification

- Full gate on eslint 10: `npm run build && npm run typecheck && npm test && npm run lint`
  (RuleTester suites + config smoke tests + dogfood `eslint .`), all green.
- **eslint-9 smoke job (widen path only) — INCLUDED.** Because the widened peer
  claims both 9 and 10, add a CI job (or matrix axis) that installs **eslint 9**
  (the current `9.39.4`) and runs the config smoke tests + RuleTester against it,
  so "supports both" is actually tested, not merely declared. On the hard-move
  path this job is omitted (eslint 9 is no longer supported).

### 5. CI

- The existing matrix jobs already run on Node `22.x`. Add the eslint-9 smoke job
  (widen path) as its own job, wired into the aggregate `ci` gate's `needs` (same
  push-safe pattern isn't needed — it always runs). Keep it minimal (config smoke
  + RuleTester; not the full build/typecheck).

### 6. Release & coordination

- Conventional commits drive release-please: `feat(deps): …` for the widen path
  (minor); a `feat!:`/`BREAKING CHANGE:` footer for the hard-move (major 2.0.0).
- PR notes that the datastream catalog (clients/dabay6-tasks) upgrades eslint in
  lockstep afterward; on the widen path the range lets mixed versions resolve in
  the meantime.

## Out of scope

- Upgrading the consumer repos (clients/dabay6-tasks/hsp-dev-os) themselves.
- Rule-behavior changes beyond what eslint 10 / the bumped plugins force.
- The configurability work (#11) — independent.

## Risks

- A plugin with no 9+10 release forces the major (handled by the fallback).
- eslint 10 flat-config API changes could ripple into `withBase`/`withTypescript`
  /`withReact` — caught by the full gate + dogfood.
- `RuleTester` API drift would surface as failing custom-rule suites — caught by
  `npm test`.

## Acceptance

- The eslint peer + all plugins are on eslint-10-compatible versions; the path
  (widen vs major) is decided by the investigation gate and recorded.
- Full gate green on eslint 10; on the widen path, the eslint-9 smoke job is green
  too.
- Release type matches the path (minor vs major).
