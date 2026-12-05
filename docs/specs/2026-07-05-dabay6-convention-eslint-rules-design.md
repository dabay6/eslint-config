# dabay6-convention eslint rules (v3) — design

- **Status:** Approved design, pending implementation
- **Issue:** a consumer project's issue (Project A of two)
- **Date:** 2026-07-05
- **Repo:** `@dabay6/eslint-config`

## Summary

Several dabay6 TypeScript conventions are enforced by the `dabay6-*-reviewer` agents but **not** by `@dabay6/eslint-config`, so `eslint` passes clean while a review still (correctly) flags violations. This closes that gap for four conventions by making them hard rules in the shared config. Ships as **v3.0.0** (breaking — introduces errors for existing code).

**Reach decision:** full enforcement at `error` immediately (no staged `warn` period), because **the consumer project is currently the only consumer** (eslint-config Project 3 rollout is parked). Tightening now breaks only the consumer project, which its own follow-on (**Project B**, a consumer project's issue continuation) fixes in the same effort; future adopters absorb their violations when they adopt (per #378's "fix surfaced violations forward").

## Non-goals

- **Not** the consumer project violation sweep — that's Project B (separate spec/plan/execute cycle, after v3 publishes).
- Not touching other consumer repos (none consume the package yet).

## The five rule changes

Wired in the `withTypescript` preset (`src/typescript.ts`) alongside the existing type-hygiene block. **Test-file exemptions:** rules #1, #2, #4 are `off` in the existing `__tests__`/`*.test`/`*.e2e` block (matches how `no-inline-object-type` etc. are already disabled there); rule #3 stays **on** in tests.

### 1. Extend `no-inline-object-type` (error)
Today it flags inline object literals only in **casts** (`x as {…}`) and **generic args**. Extend the same detection — reusing the existing `WRAPPER_TYPES` look-through and the `Record`/`Array`/`Partial` + single-property-DOM-cast exemptions — to also fire on inline object literals in **type annotations**: variable declarations (`let parsed: {…}`), function parameters, and return types. Same rule name + severity, broader coverage. (This is what missed `doctor.ts`.)

### 2. Extend + rename `no-exported-type-outside-type-file` → `no-type-outside-type-file` (error)
Today it catches only **exported** top-level types outside `.type.ts`. Extend to also flag **unexported** top-level `type`/`interface` declarations in non-`.type.ts` files (the `EnvironmentRecord` case), keeping the `.d.ts`/`.props.ts` exemptions. Since it then governs *all* top-level named types, rename it `no-type-outside-type-file` for accuracy — safe: the preset enables it internally and no consumer references the old name; v3 is breaking regardless.

### 3. New: `dabay6/no-relative-parent-import` (error)
Flags **static** `import`/`import type` declarations whose source begins with `../`, directing the author to a configured path alias. **Exempts dynamic `import()` expressions** (bundlers require those relative — the reviewer's noted carve-out) and `require`. ~30-line AST rule; custom (not the community `import-x/no-relative-parent-imports`) to guarantee the dynamic-import exemption and full control.

### 4. New: JSDoc pair (custom; shared detection helper)
A "documentable standalone function?" + "public-vs-internal?" classifier, shared by two rules:
- **`dabay6/require-jsdoc-public` → `error`:** exported function declarations, exported `const`-assigned arrow/function-expressions, and non-`private`/`protected` class methods that lack a leading `/** … */` block.
- **`dabay6/require-jsdoc-internal` → `warn`:** non-exported top-level functions, module-level `const` helpers (e.g. `buildEnvObject`), and `private`/`protected` class methods.
- **Both exempt** inline/nested callback arrows (arguments to calls, arrows nested inside function bodies). Only named/standalone functions are in scope.

Custom (not `eslint-plugin-jsdoc`) because that plugin carries one severity and its `publicOnly` keys off ES exports, not TS class-accessibility — it can't express the public-method/private-method × two-severity split. No new runtime dependency.

## Severity summary

| Rule | Severity |
|---|---|
| `no-inline-object-type` (extended) | error |
| `no-type-outside-type-file` (extended+renamed) | error |
| `dabay6/no-relative-parent-import` (new) | error |
| `dabay6/require-jsdoc-public` (new) | error |
| `dabay6/require-jsdoc-internal` (new) | warn |

## Testing

- Each rule: `RuleTester` unit tests — valid + invalid fixtures, **including exemption cases** (Record/Array/Partial inline OK; `.d.ts`/`.props.ts` OK; **dynamic `import('../…')` OK**; inline callback arrows need no JSDoc; a `private` method is `warn`-tier not `error`).
- A preset test asserting the five rules are wired at the severities in the table.
- Package gate green: its own typecheck, lint, tests, build.

## Release

Ships as **v3.0.0**. Commits carry `feat!:`/`BREAKING CHANGE:` markers so release-please cuts the major. **Verify the major bump actually fires** — the v2/eslint-10 release misfired to a patch on non-linear history and needed a `Release-As` nudge; if release-please proposes anything below 3.0.0, force it with a `Release-As: 3.0.0` commit. README + a `docs/migrations` note documenting the four new/extended rules + the rename.

## Open items (pin during planning)

- Rule #4 JSDoc edge cases: function overloads, getters/setters, object-literal shorthand methods, and re-exported functions — decide exempt vs required in the plan.
- Rule #2: confirm the rename doesn't collide with any `configs`/docs references within the package that DO name the rule.

## Handoff

Once v3 publishes: **Project B** (a consumer project's issue continuation) bumps `@dabay6/eslint-config` to `^3.0.0` in the consumer project and sweeps the surfaced violations — its own spec/plan/execute cycle, sized against the real violation counts the new rules produce.
