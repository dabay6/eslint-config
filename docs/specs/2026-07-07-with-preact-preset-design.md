# `withPreact` preset — design

- **Date:** 2026-07-07
- **Repo:** `dabay6/eslint-config`
- **Roadmap:** #39 (mirror of a consumer project's issue). Sibling: #38 `withInk`.
- **Status:** proposed. Authored autonomously per the maintainer's delegation
  (spec → plan → execute without further interaction). **Decisions I would
  normally confirm are flagged with 〔decision〕 for async review.**

## Problem

The consumer project uses [Preact](https://preactjs.com/). Preact is
browser-DOM React-like JSX, so `withReact` is close, but it wires React-specific
plugin configs (`eslint-plugin-testing-library` `flat/react`, and the JSX rules are
currently entangled in `withReact`). Preact deserves a first-class preset rather
than bending `withReact`.

## Mechanism (decided)

Reuse the **shared `src/jsx-rules.ts`** block introduced by the `withInk` work
(see `docs/specs/2026-07-07-with-ink-preset-design.md`), and build `withPreact` on
`withTypescript`, mirroring `withReact` but tuned for Preact:

```
withPreact(options) =
  tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...PREACT_GROUPS, ...(options.namedGroups ?? [])] }),
    ...testingLibraryDom,     // @testing-library flat/dom, scoped to test files
    ...jsxRules,              // shared @stylistic/jsx-*, dabay6/no-jsx-ternary, sort-jsx-props, ecmaFeatures.jsx
    ...(componentLibrary ? [reactRefreshOffBlock] : [reactRefreshBlock]),
    ...(options.overrides ? [finalOverridesBlock] : []),  // withPreact owns its final block
  )
```

## Decisions (flagged for review)

- 〔decision〕 **Testing = `@testing-library` `flat/dom` only** (not `flat/react`).
  Preact tests with `@testing-library/preact`; `eslint-plugin-testing-library`
  ships no Preact config, and its `flat/react` rules assume React internals.
  `flat/dom` is framework-agnostic DOM-testing hygiene and is the safe subset.
  *Revisit if the consumer project wants React-compat testing rules.*
- 〔decision〕 **Keep `react-refresh/only-export-components`** (with the
  `componentLibrary` flag to disable it, as in `withReact`). Preact HMR uses
  Prefresh, which has the same "only export components for fast-refresh safety"
  constraint, so the export-hygiene rule still applies. A consumer project's issue says "drop
  react-refresh/HMR *where they don't apply*" — for a Prefresh app it does apply.
  *Revisit if the Preact target is not an HMR app (e.g. a Preact component lib →
  use `componentLibrary: true`).*
- 〔decision〕 **Import hoisting via `PREACT_GROUPS`** — leading groups for
  `^preact$` and `^preact/.+` (parallel to `REACT_GROUPS`). Pure-Preact projects
  import from `preact` / `preact/hooks` / `preact/compat`.
- 〔decision〕 **No `settings.react.version`** — nothing in the shared JSX block or
  the DOM testing block needs `eslint-plugin-react` (this package does not depend on
  it), so the vestigial React `settings` from `withReact` is not carried over.
- **Globals/env:** browser globals (already in the base TS block) are correct for
  Preact; no change. (`no-undef` is off under typescript-eslint anyway.)

## Public API

```ts
export const withPreact: (options?: WithPreactOptions) => ConfigArray;
```

- **`WithPreactOptions`** (`src/types/with-preact-options.type.ts`):
  `WithReactOptions`-shaped — inherits everything from `WithTypescriptOptions` plus
  `componentLibrary?: boolean` (disables `react-refresh/only-export-components` for
  Preact component libraries). Distinct name for symmetry and future Preact options.
- **`PREACT_GROUPS`** (internal to `src/preact.ts`): leading `preact` import groups.
- **`dabay6.configs.preact`** — zero-config getter (`withPreact()`), added to the
  `Dabay6Plugin` type + `configs` const. Fresh array per access.
- Named export `withPreact` and type export `WithPreactOptions` from `src/index.ts`.

`withPreact` owns the final `dabay6/overrides` block (does not pass `overrides` down),
consistent with the other factories.

## Files

- Create `src/preact.ts` — `withPreact` + `PREACT_GROUPS`.
- Create `src/types/with-preact-options.type.ts` — `WithPreactOptions`.
- Reuse `src/jsx-rules.ts` (from the withInk work) and the testing-library `flat/dom`
  wiring (extract a small shared helper if `withReact` and `withPreact` both need
  just `flat/dom` — otherwise inline).
- Modify `src/index.ts` — export `withPreact` + `WithPreactOptions`; add `configs.preact`.
- Modify `src/types/dabay6-plugin.type.ts` — add the `preact` member.
- Modify `README.md` — document `withPreact` and add `dabay6.configs.preact` to the table.

## Testing

- **Unit (`__tests__/preact.test.ts`):** `withPreact` includes the JSX block
  (`dabay6/no-jsx-ternary` at error, `sort-jsx-props`), hoists `preact` import groups,
  includes a testing-library `flat/dom` block scoped to test files, and (default)
  wires `react-refresh/only-export-components` at warn; `componentLibrary: true`
  turns it off.
- **Behavior (`__tests__/preact-behavior.test.ts`):** real `ESLint` over a tiny
  Preact `.tsx` fixture — JSX parses, and a JSX ternary trips `dabay6/no-jsx-ternary`.
- **Discoverability:** `configs.preact` getter test in `index.test.ts`.

## Interactions

- Depends on the `src/jsx-rules.ts` extraction from the `withInk` work — implemented
  in the same branch/PR (framework presets), extraction executed once.
- `withReact` is unaffected beyond the shared-block refactor (its tests guard it).

## Acceptance

- `withPreact`, `WithPreactOptions`, `PREACT_GROUPS`, `configs.preact` captured.
- The flagged 〔decision〕 items are documented for async review.
- Reuses the shared `jsx-rules` module (no JSX-rule duplication across react/ink/preact).
- An implementation plan follows.
