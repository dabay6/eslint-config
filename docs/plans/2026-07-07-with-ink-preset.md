# withInk Preset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or subagent-driven-development) to implement task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ship `withInk` (React-for-terminal preset) on `withTypescript`, built on a shared `jsx-rules` block extracted from `withReact`.

**Architecture:** Extract `withReact`'s JSX rules into `src/jsx-rules.ts` (shared, framework-agnostic JSX hygiene). Refactor `withReact` to consume it (behavior-preserving). `withInk` = `withTypescript` + `jsxRules` + react/ink import hoisting, with no react-refresh/testing-library.

**Tech Stack:** TypeScript, ESLint flat config, `@stylistic/eslint-plugin`, `perfectionist`, `typescript-eslint`, Vitest.

## Global Constraints

- Design: `docs/specs/2026-07-07-with-ink-preset-design.md` (authoritative).
- **Use relative `./` imports** for same-dir/descendant modules; reserve `@/` only for upward imports the `dabay6/no-relative-parent-import` rule would block (learned from PR #40 review).
- Follow the `tseslint.config()` idiom incl. the standing `// eslint-disable-next-line @typescript-eslint/no-deprecated` comment.
- Named option types in their own `*.type.ts`; JSDoc every export/option; object literals/keys stay alphabetically sorted (run `npm run lint:fix`); comment/line max-len 120.
- Verify: `npm run build`, `npm run typecheck`, `npm test`, `npm run lint` (build before lint — repo lints against `dist`).
- Conventional commits, body lines ≤100 chars, cspell gate (avoid tool-name tokens or add to `.cspell/dabay6.txt`).
- Getters return a fresh array per access (repo convention).

---

## Task 1: Extract the shared `jsx-rules` block; refactor `withReact`

**Files:** Create `src/jsx-rules.ts`; Modify `src/react.ts`; Test: existing `__tests__/react.test.ts` (regression).

**Interfaces:** Produces `jsxRules` — a `tseslint.config(...)` array for `**/*.tsx` with `ecmaFeatures.jsx`, the `@stylistic/jsx-*` rules, `dabay6/no-jsx-ternary`, and `perfectionist/sort-jsx-props` (plugins `{ dabay6 }`). Excludes `react-refresh/only-export-components` and `settings.react`.

- [ ] **Step 1: Read `src/react.ts`** and identify the `dabay6/react` block. Copy its `**/*.tsx` block into `src/jsx-rules.ts` as an exported `jsxRules`, dropping the `react-refresh/only-export-components` rule and the `settings.react` block; keep `plugins: { dabay6 }`, `ecmaFeatures.jsx`, all `@stylistic/jsx-*`, `dabay6/no-jsx-ternary`, `perfectionist/sort-jsx-props`.

- [ ] **Step 2: Refactor `src/react.ts`** to `...jsxRules` in place of that block, then append its React-specific pieces separately: a `**/*.tsx` block wiring `react-refresh/only-export-components` (`['warn', { allowConstantExport: true }]`) with `plugins: { 'react-refresh': reactRefresh }`/`settings.react`, plus the existing testing-library blocks, `reactRefresh.configs.vite()`, and the `componentLibrary` push. Keep the final `overrides` block last.

- [ ] **Step 3: Verify regression** — `npm test -- react && npm run typecheck`. Expected: PASS unchanged. If a react test asserts a rule/setting that moved, reconcile so `withReact`'s output is behavior-equivalent.

- [ ] **Step 4: Lint + commit** — `npm run lint:fix && npm run build && npm run lint`; commit `refactor(config): extract shared jsx-rules block from withReact`.

---

## Task 2: `withInk` factory + `INK_GROUPS` + `WithInkOptions`

**Files:** Create `src/ink.ts`, `src/types/with-ink-options.type.ts`; Test: `__tests__/ink.test.ts`.

**Interfaces:** Produces `withInk(options?: WithInkOptions) => ConfigArray`; `WithInkOptions = WithTypescriptOptions`; `INK_GROUPS` (internal) hoisting `^react$` and `^ink$`/`^ink-.+` as leading groups.

- [ ] **Step 1: Failing unit test** (`__tests__/ink.test.ts`):

```ts
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withInk } from '@/ink.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

describe('withInk', () => {
  test('wires the JSX rules (no-jsx-ternary at error, sort-jsx-props)', () => {
    const cfg = withInk({ tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['dabay6/no-jsx-ternary'] === 'error' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['perfectionist/sort-jsx-props'] })).toBe(true);
  });

  test('hoists react and ink as leading import groups', () => {
    const cfg = withInk({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['perfectionist/sort-imports'] })!;
    const opts = (block.rules!['perfectionist/sort-imports'] as ['error', Record<string, unknown>])[1];
    const names = (opts.customGroups as Array<{ groupName: string }>).map((g) => { return g.groupName });

    expect(names).toContain('react');
    expect(names).toContain('ink');
  });

  test('does NOT wire react-refresh or a testing-library block', () => {
    const cfg = withInk({ tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['react-refresh/only-export-components'] !== undefined })).toBe(false);
    expect(cfg.some((c) => { return c.name?.includes('testing-library') })).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- ink` → FAIL (module missing).

- [ ] **Step 3: Implement `src/types/with-ink-options.type.ts`:**

```ts
import type { WithTypescriptOptions } from './with-typescript-options.type.ts';

/** Options for {@link withInk}. Currently identical to {@link WithTypescriptOptions}. */
export type WithInkOptions = WithTypescriptOptions;
```

- [ ] **Step 4: Implement `src/ink.ts`** — mirror `withReact`'s structure minus browser bits:

```ts
import tseslint from 'typescript-eslint';

import type { NamedImportGroup } from './types/named-import-group.type.ts';
import type { WithInkOptions } from './types/with-ink-options.type.ts';

import { jsxRules } from './jsx-rules.ts';
import { withTypescript } from './typescript.ts';

/** Leading import groups hoisting `react` and `ink` above other imports. */
const INK_GROUPS: NamedImportGroup[] = [
  { name: 'react', patterns: ['^react$'], position: 'leading' },
  { name: 'ink', patterns: ['^ink$', '^ink-.+'], position: 'leading' },
];

/**
 * ESLint preset for Ink (React rendered to the terminal). Extends the TypeScript
 * preset with the shared JSX rules; no react-refresh or DOM testing-library.
 *
 * @param options - Same options as {@link withTypescript}.
 * @returns A typescript-eslint flat-config array.
 */
export const withInk = ({ namedGroups = [], overrides, ...options }: WithInkOptions = {}) => {
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...INK_GROUPS, ...namedGroups] }),
    ...jsxRules,
    ...(overrides ? [{ name: 'dabay6/overrides', rules: overrides }] : [])
  );
};
```

- [ ] **Step 5: Verify** — `npm test -- ink && npm run typecheck` → PASS. `npm run lint:fix`.

- [ ] **Step 6: Commit** — `feat(config): add withInk preset for ink terminal apps`.

---

## Task 3: Behavior test (Ink `.tsx` fixture)

**Files:** Create `__tests__/fixtures/ink-app/` (+ tsconfig) and `__tests__/ink-behavior.test.ts`.

- [ ] **Step 1: Fixture** — `__tests__/fixtures/ink-app/tsconfig.json` (same shape as `fixtures/ts`), and `src/ok.tsx` (a valid Ink component: `import { Text } from 'ink';` returning `<Text>hi</Text>` via a `renderX` function — no JSX ternary), and `src/bad.tsx` (a component whose return is a JSX ternary, to trip `dabay6/no-jsx-ternary`).

- [ ] **Step 2: Behavior test** — run real `ESLint` with `overrideConfig: withInk({ tsconfigRootDir: ROOT })` over the fixtures; assert `ok.tsx` has no `dabay6/no-jsx-ternary` message and `bad.tsx` has one. Add `ink` to the fixture's deps only if resolution requires it — otherwise mark the import with the resolver-ignore already in `withTypescript` (or use a relative import to avoid needing the `ink` package). Prefer a self-contained fixture that does not require installing `ink`.

- [ ] **Step 3: Verify + commit** — `npm test -- ink-behavior`; commit `test(config): behavior test for withInk`.

---

## Task 4: Export + `configs.ink`

**Files:** Modify `src/index.ts`, `src/types/dabay6-plugin.type.ts`; Test `__tests__/index.test.ts`.

- [ ] **Step 1: Failing test** — add to `index.test.ts`: `withInk` is a function export and `dabay6.configs.ink` is an array with the JSX rules.
- [ ] **Step 2: Implement** — export `withInk` + `WithInkOptions` from `index.ts`; add a JSDoc'd `get ink() { return withInk(); }` to `configs`; add `ink: ReturnType<typeof withInk>` to `Dabay6Plugin`.
- [ ] **Step 3: Verify + commit** — `npm test -- index && npm run typecheck`; commit `feat(config): export withInk and configs.ink`.

---

## Task 5: README + gate (shared with withPreact — see combined gate in the withPreact plan)

- [ ] Document `withInk` in the README presets table + a short usage section; full gate. (Executed together with withPreact's docs/gate to avoid churn — see `2026-07-07-with-preact-preset.md` Task 3.)

## Self-Review

- jsx-rules extraction behavior-preserving for withReact → Task 1 (react.test.ts guards). ✓
- withInk = withTypescript + jsxRules + react/ink groups, no refresh/testing-library → Task 2. ✓
- Behavior verified on a fixture → Task 3. ✓
- Exports + configs.ink → Task 4. ✓
