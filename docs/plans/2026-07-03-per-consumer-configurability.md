# Per-consumer configurability Implementation Plan

> **Status: COMPLETED (2026-07-07).** All three slices were implemented on branch
> `feat/per-consumer-configurability` (base `main` @ 3.0.1, after #7/#10/#12 all
> merged). The `overrides`/`idLength`/`unsafe`/`testFiles` factory options, the
> `disableUnsafe`/`relaxTests` appended blocks, and the discoverable typed
> `configs` (via the `Dabay6Plugin` type) all shipped with tests, README docs, and a
> green build/typecheck/test/lint gate.
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Note:** This plan is the deliverable of issue #11 (design + plan; no code under #11). It is authored for a **future** implementation effort and is deliberately sliced into three independently-shippable phases (Slice 1/2/3). Each slice can be its own branch/PR. Do not start execution as part of #11.

**Goal:** Make the shared config tunable per-consumer via discoverable, typed factory options (`overrides`, `idLength`, `unsafe`, `testFiles`) plus named appended blocks (`disableUnsafe`, `relaxTests`), while keeping presets zero-config.

**Architecture:** Extend the existing `WithBaseOptions → WithTypescriptOptions → WithReactOptions` option chain and the `withBase`/`withTypescript`/`withReact` factories. Each new option appends or merges a config block; the general `overrides` block is always last. New appended blocks follow the `biomeCompat` pattern (canonical constant + `tseslint.config` block + named export + typed `configs` member). Fix the default-export typing so `configs` members are discoverable.

**Tech Stack:** TypeScript, ESLint flat config, typescript-eslint, `@stylistic/eslint-plugin`, Vitest, tsup.

## Global Constraints

- Design doc: `docs/specs/2026-07-03-per-consumer-configurability-design.md` (authoritative).
- All new options are optional and backward-compatible; defaults preserve current behavior.
- **Every new option field and every new `configs` member carries a JSDoc comment** (discoverability is a hard requirement).
- Appended blocks are exposed BOTH as named exports and as JSDoc'd `configs` members; canonical rule lists are single-source-of-truth (mirroring `BIOME_OWNED_STYLISTIC_RULES`).
- `overrides` is merged as the **final** block; the factory the consumer calls owns it (inner factory calls do not re-append it).
- Follow the repo's `tseslint.config()` idiom incl. the standing `// eslint-disable-next-line @typescript-eslint/no-deprecated` comment.
- Verify commands (repo root): `npm run build`, `npm run typecheck`, `npm test`, `npm run lint`.
- Conventional-commit messages (commit-msg hook active once #10 merges): `feat(config): …`, `test: …`, `docs: …`.
- Base this work on `main` **after #12 (`biomeCompat`) and #10 (husky) merge**, so the `biomeCompat` pattern and hook are present.

---

## Slice 1 — Discoverability foundation + `overrides`

### Task 1: Make `configs` members discoverable (typed default export)

**Files:**
- Modify: `src/index.ts`
- Test: `__tests__/index.test.ts`

**Interfaces:**
- Produces: a default export whose `configs` object exposes named, JSDoc'd members (`base`, `react`, `tailwind`, `typescript`, `biomeCompat`, and later `disableUnsafe`/`relaxTests`) with preserved member types — replacing the blanket `as unknown as ESLint.Plugin`.

- [ ] **Step 1: Write the failing test** — add to `__tests__/index.test.ts`:

```ts
  test('configs exposes named members (compile-time discoverability guard)', () => {
    // Runtime proxy for the type-level guarantee: the known keys exist.
    const keys = Object.keys(dabay6.configs!);

    expect(keys).toEqual(expect.arrayContaining(['base', 'biomeCompat', 'react', 'tailwind', 'typescript']));
  });
```

- [ ] **Step 2: Run test to verify current state**

Run: `npm test -- index`
Expected: PASS already for the runtime keys (the getters exist). The real deliverable is the TYPE change; guard it with `npm run typecheck` in Step 4.

- [ ] **Step 3: Replace the flattening cast with a member-preserving typed plugin**

  Technique: keep the `configs` object's literal type and cast ONLY at the boundary
  (the `configs` value → `ESLint.Plugin['configs']`), so `dabay6.configs.<member>`
  retains its type + JSDoc. Note: a plain `satisfies ESLint.Plugin` will not compile
  here — the typescript-eslint `ConfigArray` values don't satisfy `@eslint/core`'s
  expected `configs` type (the documented cross-package gap), which is exactly why a
  scoped assertion is used rather than `satisfies`.

In `src/index.ts`, define the plugin so `configs` keeps precise member types while still satisfying `ESLint.Plugin` at the boundary. Replace:

```ts
const plugin = {
  ...dabay6Plugin,
  configs: { /* getters */ },
} as unknown as ESLint.Plugin;

export default plugin;
```

with a shape that preserves members (the `configs` values are typescript-eslint `ConfigArray`s; cast only the `configs` value to the loose plugin config type at the boundary, not the whole object):

```ts
import type { ESLint } from 'eslint';

// Keep precise member types for consumer IntelliSense; the cast is scoped to the
// `configs` VALUE (the known typescript-eslint vs @eslint/core FlatConfig gap),
// so `dabay6.configs.<member>` still autocompletes with JSDoc.
const configs = {
  /** JS/TS-agnostic base rules (import order, unicorn, stylistic, perfectionist). */
  get base() {
    return withBase();
  },
  /** Disables the @stylistic rules a formatter (Biome) owns. Spread after a preset. */
  get biomeCompat() {
    return createBiomeCompat();
  },
  /** Extends `typescript` with React, jest-dom, and testing-library rules. */
  get react() {
    return withReact();
  },
  /** Adds eslint-plugin-tailwindcss (opt-in; keep separate from React). */
  get tailwind() {
    return withTailwind();
  },
  /** Extends `base` with typed TypeScript rules and the dabay6 custom rules. */
  get typescript() {
    return withTypescript();
  },
};

const plugin = {
  ...dabay6Plugin,
  configs: configs as unknown as ESLint.Plugin['configs'],
};

export default plugin as ESLint.Plugin & { configs: typeof configs };
```

Note: the exact incantation may need adjustment to satisfy `tsc` — the REQUIREMENT is that `dabay6.configs.biomeCompat` autocompletes with its JSDoc in a consumer editor (verify by hovering in a scratch consumer, or by `tsc` accepting `const x: ConfigArray = dabay6.configs.biomeCompat`). Keep JSDoc on each getter.

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm test -- index`
Expected: PASS. Add a type-level assertion file if helpful (e.g. `__tests__/types.test-d.ts` is out of scope unless the repo adopts `tsd`); otherwise the typecheck + the arrayContaining test guard it.

- [ ] **Step 5: Commit**

```bash
git add src/index.ts __tests__/index.test.ts
git commit -m "feat(config): expose named typed configs members for discoverability"
```

### Task 2: `overrides` option

**Files:**
- Modify: `src/types/with-base-options.type.ts`, `src/base.ts`, `src/typescript.ts`, `src/react.ts`
- Test: `__tests__/base.test.ts`, `__tests__/typescript.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `WithBaseOptions.overrides?: Linter.RulesRecord`; each factory appends a final `{ name: 'dabay6/overrides', rules: overrides }` block when provided.

- [ ] **Step 1: Write the failing test** — add to `__tests__/base.test.ts`:

```ts
  test('overrides adds a final dabay6/overrides block with the given rules', () => {
    const cfg = withBase({ overrides: { 'id-length': 'off' } });
    const block = cfg.find((c) => { return c.name === 'dabay6/overrides' });

    expect(block).toBeDefined();
    expect(block!.rules!['id-length']).toBe('off');
    expect(cfg.at(-1)).toBe(block); // must be last (last-wins)
  });
```

and to `__tests__/typescript.test.ts`:

```ts
  test('overrides is the final block in withTypescript', () => {
    const cfg = withTypescript({ overrides: { 'id-length': 'off' }, tsconfigRootDir: ROOT });

    expect(cfg.at(-1)!.name).toBe('dabay6/overrides');
    expect(cfg.at(-1)!.rules!['id-length']).toBe('off');
  });
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- base typescript`
Expected: FAIL — no `dabay6/overrides` block.

- [ ] **Step 3: Implement**

In `src/types/with-base-options.type.ts` add:

```ts
import type { Linter } from 'eslint';
// ...
  /** Extra rules merged as the final config block (last-wins). Arbitrary per-consumer severity overrides. */
  overrides?: Linter.RulesRecord;
```

In `src/base.ts`: destructure `overrides`, and append as the final arg of `tseslint.config(...)`:

```ts
    ...(overrides ? [{ name: 'dabay6/overrides', rules: overrides }] : [])
```

In `src/typescript.ts`: destructure `overrides`; do NOT pass it into `withBase` (strip it); append the same final block after the ts/test blocks so it is strictly last:

```ts
  const baseConfig = [...withBase({ formatter, internalPatterns: [...], namedGroups })]; // no overrides here
  // ... existing tseslint.config(...baseConfig, { dabay6/typescript }, { dabay6/tests }) ...
  // then append last:
  //   ...(overrides ? [{ name: 'dabay6/overrides', rules: overrides }] : [])
```

In `src/react.ts`: destructure `overrides`; do NOT pass to `withTypescript`; append the final block last in its own `tseslint.config(...)`.

(Extract a tiny helper `overridesBlock(overrides)` in a shared module if the triple duplication is flagged by review; otherwise the 1-line ternary is acceptable.)

- [ ] **Step 4: Verify**

Run: `npm test -- base typescript && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/types/with-base-options.type.ts src/base.ts src/typescript.ts src/react.ts __tests__/base.test.ts __tests__/typescript.test.ts
git commit -m "feat(config): add overrides option merged as the final block"
```

### Task 3: Slice-1 gate + README

- [ ] **Step 1: Full gate** — `npm run build && npm run typecheck && npm test && npm run lint` (all green).
- [ ] **Step 2: README** — document `overrides` (factory option) and note `dabay6.configs.*` members are discoverable. Show a preset user appending a native `{ rules }` block as the one-off escape hatch.
- [ ] **Step 3: Commit** — `docs(config): document overrides option and configs discoverability`.

---

## Slice 2 — `idLength` + `unsafe` + `disableUnsafe`

### Task 4: `idLength` option

**Files:** Modify `src/types/with-base-options.type.ts`, `src/base.ts`; Test `__tests__/base.test.ts`.

**Interfaces:** Produces `WithBaseOptions.idLength?: { exceptions?: string[]; min?: number }`; merges into the base `id-length` rule.

- [ ] **Step 1: Failing test** (`__tests__/base.test.ts`):

```ts
  test('idLength extends exceptions and overrides min', () => {
    const cfg = withBase({ idLength: { exceptions: ['x'], min: 3 } });
    const block = cfg.find((c) => { return c.rules?.['id-length'] });
    const opts = (block!.rules!['id-length'] as ['error', { exceptions: string[]; min: number }])[1];

    expect(opts.min).toBe(3);
    expect(opts.exceptions).toEqual(expect.arrayContaining(['_', 'a', 'b', 'e', 'g', 'i', 'r', 'x']));
  });
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- base` → FAIL.

- [ ] **Step 3: Implement.** In the type file add:

```ts
  /** Tune the base `id-length` rule. `exceptions` concatenate onto the defaults; `min` overrides. */
  idLength?: { exceptions?: string[]; min?: number };
```

In `src/base.ts`, replace the hardcoded `id-length` value with a computed one:

```ts
const DEFAULT_ID_LENGTH_EXCEPTIONS = ['_', 'a', 'b', 'e', 'g', 'i', 'r'];
// inside withBase, before tseslint.config:
const idLengthRule = [
  'error',
  {
    exceptions: [...DEFAULT_ID_LENGTH_EXCEPTIONS, ...(idLength?.exceptions ?? [])],
    min: idLength?.min ?? 2,
  },
] as const;
// in the enterprise/base rules: 'id-length': idLengthRule,
```

- [ ] **Step 4: Verify** — `npm test -- base && npm run typecheck` → PASS.
- [ ] **Step 5: Commit** — `feat(config): add idLength option merging into the id-length rule`.

### Task 5: `unsafe` option + canonical family list

**Files:** Create `src/no-unsafe.ts`; Modify `src/types/with-typescript-options.type.ts`, `src/typescript.ts`; Test `__tests__/typescript.test.ts`.

**Interfaces:** Produces `NO_UNSAFE_RULES: readonly string[]` (the 5 `@typescript-eslint/no-unsafe-*` names) and `WithTypescriptOptions.unsafe?: boolean` (default true); when false, those rules are set `'off'`.

- [ ] **Step 1: Failing test** (`__tests__/typescript.test.ts`) — iterate the
      canonical `NO_UNSAFE_RULES` list (single source of truth), which the import
      also makes this test RED until Step 3 creates `src/no-unsafe.ts`:

```ts
import { NO_UNSAFE_RULES } from '@/no-unsafe.ts';
// ...
  test('unsafe:false disables the no-unsafe-* family', () => {
    const cfg = withTypescript({ tsconfigRootDir: ROOT, unsafe: false });
    const offAll = NO_UNSAFE_RULES.every((rule) => {
      return cfg.some((c) => { return c.rules?.[rule] === 'off' });
    });

    expect(offAll).toBe(true);
  });
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- typescript` → FAIL.

- [ ] **Step 3: Implement.** Create `src/no-unsafe.ts`:

```ts
/** The `@typescript-eslint/no-unsafe-*` rule family (single source of truth). */
export const NO_UNSAFE_RULES = [
  '@typescript-eslint/no-unsafe-argument',
  '@typescript-eslint/no-unsafe-assignment',
  '@typescript-eslint/no-unsafe-call',
  '@typescript-eslint/no-unsafe-member-access',
  '@typescript-eslint/no-unsafe-return',
] as const;
```

Add to the options type: `/** When false, turns off the @typescript-eslint/no-unsafe-* family. Default true. */ unsafe?: boolean;`.

In `src/typescript.ts`, when `unsafe === false`, append a block:

```ts
    ...(unsafe === false
      ? [{ name: 'dabay6/no-unsafe-off', rules: Object.fromEntries(NO_UNSAFE_RULES.map((r) => [r, 'off'] as const)) }]
      : [])
```

(placed before the final `overrides` block from Task 2, so a consumer can still re-enable via `overrides`).

- [ ] **Step 4: Verify** — `npm test -- typescript && npm run typecheck` → PASS.
- [ ] **Step 5: Commit** — `feat(config): add unsafe option toggling the no-unsafe family`.

### Task 6: `disableUnsafe` appended block

**Files:** Modify `src/no-unsafe.ts`, `src/index.ts`; Test `__tests__/index.test.ts` (or a dedicated `__tests__/no-unsafe.test.ts`).

**Interfaces:** Produces `disableUnsafe` (flat-config array) named export + `dabay6.configs.disableUnsafe`.

- [ ] **Step 1: Failing test** (`__tests__/no-unsafe.test.ts`):

```ts
import { describe, expect, test } from 'vitest';

import { disableUnsafe, NO_UNSAFE_RULES } from '@/no-unsafe.ts';

describe('disableUnsafe', () => {
  test('turns every no-unsafe-* rule off in one block', () => {
    const block = disableUnsafe.find((c) => { return c.name === 'dabay6/disable-unsafe' });

    for (const rule of NO_UNSAFE_RULES) {
      expect(block!.rules![rule]).toBe('off');
    }
  });
});
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- no-unsafe` → FAIL.

- [ ] **Step 3: Implement.** In `src/no-unsafe.ts` add (mirroring `biome-compat.ts`):

```ts
import tseslint from 'typescript-eslint';
// ...
// eslint-disable-next-line @typescript-eslint/no-deprecated
export const disableUnsafe = tseslint.config({
  name: 'dabay6/disable-unsafe',
  rules: Object.fromEntries(NO_UNSAFE_RULES.map((rule) => { return [rule, 'off'] as const })),
});
```

In `src/index.ts`: `export { disableUnsafe, NO_UNSAFE_RULES } from './no-unsafe.ts';` and add a JSDoc'd `get disableUnsafe() { return disableUnsafe; }` to `configs` (alphabetical).

- [ ] **Step 4: Verify** — `npm test -- no-unsafe index && npm run typecheck` → PASS.
- [ ] **Step 5: Commit** — `feat(config): add disableUnsafe appended block`.

### Task 7: Slice-2 gate + README

- [ ] Full gate green; README documents `idLength`, `unsafe`, and `dabay6.configs.disableUnsafe`; commit `docs(config): document idLength, unsafe, and disableUnsafe`.

---

## Slice 3 — `testFiles` + `relaxTests`

### Task 8: `testFiles` option

**Files:** Modify `src/types/with-typescript-options.type.ts`, `src/typescript.ts`; Test `__tests__/typescript.test.ts`.

**Interfaces:** Produces `WithTypescriptOptions.testFiles?: { globs?: string[]; off?: string[] }`; extends the internal `dabay6/tests` block's `files` and adds `off` rules.

- [ ] **Step 1: Failing test** (`__tests__/typescript.test.ts`):

```ts
  test('testFiles extends the dabay6/tests block globs and off-rules', () => {
    const cfg = withTypescript({ testFiles: { globs: ['**/*.spec.ts'], off: ['no-console'] }, tsconfigRootDir: ROOT });
    const testsBlock = cfg.find((c) => { return c.name === 'dabay6/tests' });

    expect(testsBlock!.files).toEqual(expect.arrayContaining(['**/*.spec.ts']));
    expect(testsBlock!.rules!['no-console']).toBe('off');
  });
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- typescript` → FAIL.

- [ ] **Step 3: Implement.** Add the option type:

```ts
  /** Extend the test-file config block: extra `globs` and extra rule names to turn `off` in tests. */
  testFiles?: { globs?: string[]; off?: string[] };
```

In `src/typescript.ts`, build the `dabay6/tests` block's `files` and `rules` from the defaults plus `testFiles`:

```ts
const TEST_GLOBS = ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}', '**/*.e2e.{ts,tsx}'];
// files: [...TEST_GLOBS, ...(testFiles?.globs ?? [])]
// rules: { <existing test offs>, ...Object.fromEntries((testFiles?.off ?? []).map((r) => [r, 'off'] as const)) }
```

- [ ] **Step 4: Verify** — `npm test -- typescript && npm run typecheck` → PASS.
- [ ] **Step 5: Commit** — `feat(config): add testFiles option extending the test block`.

### Task 9: `relaxTests` appended block

**Files:** Create `src/relax-tests.ts`; Modify `src/index.ts`; Test `__tests__/relax-tests.test.ts`.

**Interfaces:** Produces `relaxTests` named export + `dabay6.configs.relaxTests` — a test-glob-scoped block turning off a fixed, documented set of rules noisy in tests.

- [ ] **Step 1: Decide the fixed rule set** (pin here): the `no-unsafe-*` family (reuse `NO_UNSAFE_RULES`), `id-length`, and `@typescript-eslint/no-magic-numbers` if enabled. Scope to `TEST_GLOBS`.

  **Reconcile the pre-existing test-glob divergence (do this in Task 8 or here).** The repo currently has two different test-glob constants: `src/react.ts` uses `TEST_FILES = ['**/__tests__/**', …]` while `src/typescript.ts` uses `['**/__tests__/**/*.{ts,tsx}', …]`. When extracting the shared `TEST_GLOBS` constant (Task 8), also replace `react.ts`'s local `TEST_FILES` with the shared `TEST_GLOBS` so `relaxTests`, the `testFiles` option, and `withReact`'s test scoping all agree on `**/__tests__/**/*.{ts,tsx}`. If a deliberate difference is intended, document why instead.

- [ ] **Step 2: Failing test** (`__tests__/relax-tests.test.ts`):

```ts
import { describe, expect, test } from 'vitest';

import { relaxTests } from '@/relax-tests.ts';

describe('relaxTests', () => {
  test('is scoped to test globs and turns off id-length + no-unsafe family', () => {
    const block = relaxTests.find((c) => { return c.name === 'dabay6/relax-tests' });

    expect(block!.files).toEqual(expect.arrayContaining(['**/*.test.{ts,tsx}']));
    expect(block!.rules!['id-length']).toBe('off');
    expect(block!.rules!['@typescript-eslint/no-unsafe-call']).toBe('off');
  });
});
```

- [ ] **Step 3: Run to verify it fails** — `npm test -- relax-tests` → FAIL.

- [ ] **Step 4: Implement** `src/relax-tests.ts` (reuse `NO_UNSAFE_RULES`, scope to `TEST_GLOBS`), export from `index.ts` as a named export + JSDoc'd `configs.relaxTests` getter.

- [ ] **Step 5: Verify** — `npm test -- relax-tests index && npm run typecheck` → PASS.
- [ ] **Step 6: Commit** — `feat(config): add relaxTests appended block`.

### Task 10: Slice-3 gate + README + spec status

- [ ] Full gate green; README documents `testFiles` + `dabay6.configs.relaxTests`; flip the design spec's status note if tracking per-slice; commit `docs(config): document testFiles and relaxTests`.

---

## Self-Review

**Spec coverage:**
- Mechanism (factories + blocks, presets zero-config) → whole plan. ✓
- Discoverability (named exports + typed configs) → Task 1; each block task adds a named export + JSDoc'd member. ✓
- `overrides` (final block, factory owns it) → Task 2. ✓
- `idLength` → Task 4. ✓
- `unsafe` + canonical list → Task 5. ✓
- `disableUnsafe` block → Task 6. ✓
- `testFiles` → Task 8. ✓
- `relaxTests` block → Task 9. ✓
- Slicing (1/2/3) → phase structure. ✓
- Rejected alternatives (settings-reading, preset parameterization) → not implemented (correct). ✓

**Placeholder scan:** The `relaxTests` rule set is pinned in Task 9 Step 1 (not left vague). Task 1's exact typing incantation (scoped cast on the `configs` value) is flagged as needing `tsc` adjustment with a concrete acceptance check (member autocompletes / `tsc` accepts a typed assignment) — acceptable for a forward plan where the type gap's exact resolution depends on the pinned dependency versions at implementation time.

**Type/name consistency:** `NO_UNSAFE_RULES`, `disableUnsafe`/`dabay6/disable-unsafe`, `relaxTests`/`dabay6/relax-tests`, `dabay6/overrides`, `dabay6/no-unsafe-off`, and the option names (`overrides`/`idLength`/`unsafe`/`testFiles`) are consistent across tasks and match the spec.
