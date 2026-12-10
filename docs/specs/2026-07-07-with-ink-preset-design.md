# `withInk` preset — design

- **Date:** 2026-07-07
- **Repo:** `dabay6/eslint-config`
- **Roadmap:** #38 (unblocks another consumer). Sibling: #39 `withPreact`.
- **Status:** proposed — pending review.

## Problem

The consumer CLI is built with [Ink](https://github.com/vadimdemedes/ink) — React rendered
to the terminal — and writes `.tsx` components, but has no shared-config preset to
lint them. `withReact` is the closest fit (Ink uses React + JSX), but it bakes in
browser/DOM assumptions Ink does not want: `eslint-plugin-react-refresh` (Vite HMR),
the `eslint-plugin-testing-library` DOM/react blocks, and a `componentLibrary` flag
that only toggles react-refresh. Bending `withReact` to fit Ink would mean inheriting
and then negating those pieces.

The consumer CLI is **blocked** on this preset to lint its source under the shared config.

## Mechanism (decided)

**Extract the JSX rules `withReact` and `withInk` share; build `withInk` on
`withTypescript`.**

- A new internal module `src/jsx-rules.ts` exports the shared JSX config block:
  the `**/*.tsx` block enabling `parserOptions.ecmaFeatures.jsx`, the
  `@stylistic/jsx-*` rules, `dabay6/no-jsx-ternary`, and `perfectionist/sort-jsx-props`.
  It **excludes** `react-refresh/only-export-components` and the `settings.react`
  block — those are React-web specific.
- `withReact` is refactored to compose that shared block plus its web-specific parts
  (testing-library DOM/react, react-refresh, the `componentLibrary` block). **Its
  output is unchanged** — the existing `react.test.ts` is the regression guard.
- `withInk` = `withTypescript(...)` + the shared JSX block, with **react + ink import
  hoisting** and **none** of react-refresh / testing-library / `componentLibrary`.

Rationale: neither factory carries the other's baggage, and the JSX rules have a
single source of truth (no drift). Rejected: extending `withReact` and disabling its
browser bits (leaky, negation-heavy); duplicating the JSX block into `withInk`
(drift risk).

## Non-issues (decided, no work needed)

- **Globals/env.** typescript-eslint disables `no-undef` (the TS compiler checks
  undefined identifiers), so the browser globals the base TS block adds are
  irrelevant to an Ink TypeScript project. No env override.
- **Testing.** `ink-testing-library` has **no ESLint plugin**, so there is nothing
  to wire; Ink test files get the standard `dabay6/tests` exemptions inherited from
  `withTypescript`. No DOM testing-library block.
- **No `componentLibrary`** — that flag only toggles react-refresh, which Ink lacks.

## Public API

```ts
export const withInk: (options?: WithInkOptions) => ConfigArray;
```

- **`WithInkOptions`** (`src/types/with-ink-options.type.ts`): identical to
  `WithTypescriptOptions` for now (inherits `formatter`, `idLength`,
  `internalPatterns`, `namedGroups`, `overrides`, `testFiles`, `tsconfigRootDir`,
  `unsafe`). A distinct name for symmetry with `WithReactOptions` and room for
  future Ink-specific options.
- **`INK_GROUPS`** (internal to `src/ink.ts`): leading import groups hoisting
  `^react$` and `^ink$` / `^ink-.+` above other imports (parallel to `REACT_GROUPS`).
  `withInk` prepends these to any caller `namedGroups`.
- **`dabay6.configs.ink`** — a zero-config getter (`withInk()` with defaults), added to
  the `Dabay6Plugin` type and the `configs` const, mirroring `configs.react`. Returns a
  fresh array per access.
- Named export `withInk` and type export `WithInkOptions` from `src/index.ts`.

## Composition

```
withInk(options) =
  tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...INK_GROUPS, ...(options.namedGroups ?? [])] }),
    ...jsxRules,          // shared @stylistic/jsx-*, dabay6/no-jsx-ternary, sort-jsx-props, ecmaFeatures.jsx
    ...(options.overrides ? [finalOverridesBlock] : []),  // withInk owns its final block (as withReact does)
  )
```

`withInk` owns the final `dabay6/overrides` block (it does not pass `overrides` down to
`withTypescript`), consistent with the ownership rule established for the other
factories.

## Files

- Create `src/jsx-rules.ts` — shared JSX block (extracted from `react.ts`).
- Create `src/ink.ts` — `withInk` + `INK_GROUPS`.
- Create `src/types/with-ink-options.type.ts` — `WithInkOptions`.
- Modify `src/react.ts` — consume `jsx-rules` (behavior-preserving).
- Modify `src/index.ts` — export `withInk` + `WithInkOptions`; add `configs.ink`.
- Modify `src/types/dabay6-plugin.type.ts` — add the `ink` member.
- Modify `README.md` — document `withInk` and add `dabay6.configs.ink` to the presets table.

## Testing

- **Regression:** existing `react.test.ts` guards the `withReact` refactor
  (output-preserving).
- **Unit (`__tests__/ink.test.ts`):**
  - `withInk` produces the JSX block (e.g. `perfectionist/sort-jsx-props` present;
    `dabay6/no-jsx-ternary` at error).
  - import groups hoist `react` and `ink` (leading, before `external`).
  - contains **no** `react-refresh/only-export-components` rule and **no**
    testing-library block.
- **Behavior (`__tests__/ink-behavior.test.ts`):** real `ESLint` over a tiny Ink
  `.tsx` fixture — JSX parses without a fatal error, and a JSX ternary trips
  `dabay6/no-jsx-ternary`.
- **Discoverability:** `configs.ink` getter test in `index.test.ts`.

## Interactions

- **`withPreact`** (#39 / a consumer project's issue): will reuse the same `jsx-rules` module —
  this refactor sets it up.
- **jest-dom note:** unaffected (Ink has no DOM testing).

## Acceptance

- `withInk`, `WithInkOptions`, `INK_GROUPS`, and `configs.ink` are captured.
- The shared `jsx-rules` extraction keeps `withReact` behavior-identical.
- Non-issues (globals, testing, componentLibrary) are recorded so they are not
  re-litigated.
- An implementation plan follows (via writing-plans).
