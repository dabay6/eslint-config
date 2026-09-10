# withPreact Preset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.
>
> **Note:** Executed on the same branch as the withInk plan (`feat/framework-presets`), **after** it — the shared `src/jsx-rules.ts` extraction (withInk Task 1) is a prerequisite and is not repeated here.

**Goal:** Ship `withPreact` on `withTypescript`, reusing the shared `jsx-rules` block, tuned for the browser Preact stack.

**Architecture:** `withPreact` = `withTypescript` + `jsxRules` + `PREACT_GROUPS` + a DOM-only `@testing-library` `flat/dom` block (test-scoped) + `react-refresh/only-export-components` (HMR/Prefresh export hygiene, toggled off by `componentLibrary`). Owns its final `overrides` block.

**Tech Stack:** TypeScript, ESLint flat config, `@stylistic`, `perfectionist`, `eslint-plugin-testing-library`, `eslint-plugin-react-refresh`, `typescript-eslint`, Vitest.

## Global Constraints

- Design: `docs/specs/2026-07-07-with-preact-preset-design.md` (authoritative; the 〔decision〕 flags there stand unless changed on review).
- Same repo conventions as the withInk plan (relative `./` imports, JSDoc, alphabetical object keys via `lint:fix`, max-len 120, conventional commits ≤100-char body, `Preact` is already in `.cspell/dabay6.txt`).
- Verify: `npm run build`, `npm run typecheck`, `npm test`, `npm run lint`.

---

## Task 1: `withPreact` factory + `PREACT_GROUPS` + `WithPreactOptions`

**Files:** Create `src/preact.ts`, `src/types/with-preact-options.type.ts`; Test `__tests__/preact.test.ts`.

**Interfaces:** Produces `withPreact(options?: WithPreactOptions) => ConfigArray`; `WithPreactOptions = WithTypescriptOptions & { componentLibrary?: boolean }`; `PREACT_GROUPS` hoisting `^preact$` / `^preact/.+`.

- [ ] **Step 1: Failing unit test** (`__tests__/preact.test.ts`): mirror `react.test.ts` — assert `withPreact({ tsconfigRootDir: ROOT })`:
  - wires the JSX rules (`dabay6/no-jsx-ternary` at error, `perfectionist/sort-jsx-props`);
  - hoists `preact` as a leading import group;
  - includes a `flat/dom` testing-library block scoped to test files (a block whose `name` includes `testing-library` and whose `files` match test globs);
  - default wires `react-refresh/only-export-components` at warn; `componentLibrary: true` turns it off;
  - does NOT include the React `flat/react` testing-library block (Preact uses DOM-only).

- [ ] **Step 2: Run to verify it fails** — `npm test -- preact` → FAIL.

- [ ] **Step 3: Implement `src/types/with-preact-options.type.ts`:**

```ts
import type { WithTypescriptOptions } from './with-typescript-options.type.ts';

/** Options for {@link withPreact}. */
export type WithPreactOptions = WithTypescriptOptions & {
  /** When true, disables `react-refresh/only-export-components` (Preact component libraries, not HMR entry points). */
  componentLibrary?: boolean;
};
```

- [ ] **Step 4: Implement `src/preact.ts`** — model on `src/react.ts` but: `PREACT_GROUPS` instead of `REACT_GROUPS`; spread `...jsxRules` (shared) instead of the inline JSX block; include only the testing-library `flat/dom` block (test-scoped, cast as `FlatConfig.Config` like react.ts), NOT `flat/react`; wire `react-refresh` (`reactRefresh.configs.vite()` + the `only-export-components` warn rule, with the `componentLibrary` off-push); no `settings.react`; own the final `overrides` block last. Use the same `TEST_GLOBS`/`FlatConfig` imports react.ts uses.

- [ ] **Step 5: Verify** — `npm test -- preact && npm run typecheck` → PASS. `npm run lint:fix`.

- [ ] **Step 6: Commit** — `feat(config): add withPreact preset`.

---

## Task 2: Behavior test + export + `configs.preact`

**Files:** Create `__tests__/fixtures/preact-app/` + `__tests__/preact-behavior.test.ts`; Modify `src/index.ts`, `src/types/dabay6-plugin.type.ts`, `__tests__/index.test.ts`.

- [ ] **Step 1: Behavior fixture + test** — self-contained Preact `.tsx` fixture (avoid needing the `preact` package installed: use a relative import for the component, and a `renderX`-with-`if` component for the OK case + a JSX-ternary component for the bad case). Run real `ESLint` with `withPreact({ tsconfigRootDir: ROOT })`; assert JSX parses and the ternary trips `dabay6/no-jsx-ternary`.

- [ ] **Step 2: Export + configs** — export `withPreact` + `WithPreactOptions` from `index.ts`; add JSDoc'd `get preact() { return withPreact(); }` to `configs`; add `preact: ReturnType<typeof withPreact>` to `Dabay6Plugin`; add an `index.test.ts` assertion (`withPreact` function + `dabay6.configs.preact` array).

- [ ] **Step 3: Verify + commit** — `npm test -- preact index && npm run typecheck && npm run lint:fix`; commit `feat(config): export withPreact and configs.preact`.

---

## Task 3: README (both presets) + full gate

**Files:** Modify `README.md`.

- [ ] **Step 1: README** — add `dabay6.configs.ink` and `dabay6.configs.preact` rows to the presets table, and short usage sections for `withInk` and `withPreact` (note: Ink = Node/terminal, no react-refresh/DOM-testing; Preact = browser, DOM-only testing-library, `componentLibrary` flag). Note `dabay6/no-jsx-ternary` now applies via the shared JSX block to react/ink/preact.

- [ ] **Step 2: Full gate** — `npm run build && npm run typecheck && npm test && npm run lint` (all green).

- [ ] **Step 3: Commit** — `docs(config): document withInk and withPreact presets`.

## Self-Review

- withPreact reuses shared jsxRules (no JSX-rule duplication) → Task 1. ✓
- DOM-only testing-library; react-refresh kept with componentLibrary toggle → Task 1 (matches spec 〔decisions〕). ✓
- Behavior verified; exports + configs.preact → Task 2. ✓
- Docs for both presets + gate → Task 3. ✓
