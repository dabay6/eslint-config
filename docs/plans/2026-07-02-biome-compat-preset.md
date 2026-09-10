# Biome-compat preset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let Biome-formatted consumers disable the formatter-owned `@stylistic/*` rules, via an appended preset `dabay6.configs.biomeCompat` and a `formatter: 'biome'` factory option, both backed by one canonical rule list.

**Architecture:** A new `src/biome-compat.ts` exports the canonical list `BIOME_OWNED_STYLISTIC_RULES` and a flat-config array `biomeCompat` (one block turning those rules off, built via `tseslint.config` so its type matches the rest of the package). `withBase` gains a `formatter` option that appends `biomeCompat`; `withTypescript`/`withReact` thread `formatter` through to `withBase`. `index.ts` re-exports `biomeCompat` and exposes `configs.biomeCompat`.

**Tech Stack:** TypeScript, ESLint flat config, typescript-eslint, `@stylistic/eslint-plugin`, Vitest, tsup.

## Global Constraints

- **14 disabled rules** (all `@stylistic/` prefixed): `arrow-parens`, `arrow-spacing`, `block-spacing`, `dot-location`, `eol-last`, `function-call-argument-newline`, `function-call-spacing`, `implicit-arrow-linebreak`, `indent`, `linebreak-style`, `max-len`, `no-multi-spaces`, `no-multiple-empty-lines`, `quotes`.
- **4 kept ON** (must NOT appear in the compat block): `@stylistic/spaced-comment`, `@stylistic/padding-line-between-statements`, `@stylistic/lines-between-class-members`, `@stylistic/no-floating-decimal`.
- Factory option is `formatter?: 'biome'` (string, single value). Preset is `biomeCompat` / `dabay6.configs.biomeCompat`.
- No Prettier support and no `eslint-config-prettier` dependency.
- `biomeCompat` block name: `dabay6/biome-compat`.
- Verify commands (repo root): `npm test`, `npm run build`, `npm run typecheck`, `npm run lint`.
- Conventional-commit messages (release-please): `feat(config): …`, `test: …`, `docs: …`.
- Follow the existing `tseslint.config()` idiom, including the standing `// eslint-disable-next-line @typescript-eslint/no-deprecated` comment that precedes each `tseslint.config(` call in this repo.

---

### Task 1: `biome-compat.ts` module + unit test

**Files:**
- Create: `src/biome-compat.ts`
- Test: `__tests__/biome-compat.test.ts`

**Interfaces:**
- Consumes: `typescript-eslint` (`tseslint.config`).
- Produces:
  - `export const BIOME_OWNED_STYLISTIC_RULES: readonly string[]` — the 14 rule names.
  - `export const biomeCompat` — a flat-config array containing one block `{ name: 'dabay6/biome-compat', rules: { <each>: 'off' } }`.

- [ ] **Step 1: Write the failing test** (`__tests__/biome-compat.test.ts`)

```ts
import { describe, expect, test } from 'vitest';

import { BIOME_OWNED_STYLISTIC_RULES, biomeCompat } from '@/biome-compat.ts';

const KEPT_ON = [
  '@stylistic/spaced-comment',
  '@stylistic/padding-line-between-statements',
  '@stylistic/lines-between-class-members',
  '@stylistic/no-floating-decimal',
];

describe('biomeCompat', () => {
  test('exposes exactly the 14 formatter-owned rules', () => {
    expect([...BIOME_OWNED_STYLISTIC_RULES].sort()).toEqual(
      [
        '@stylistic/arrow-parens',
        '@stylistic/arrow-spacing',
        '@stylistic/block-spacing',
        '@stylistic/dot-location',
        '@stylistic/eol-last',
        '@stylistic/function-call-argument-newline',
        '@stylistic/function-call-spacing',
        '@stylistic/implicit-arrow-linebreak',
        '@stylistic/indent',
        '@stylistic/linebreak-style',
        '@stylistic/max-len',
        '@stylistic/no-multi-spaces',
        '@stylistic/no-multiple-empty-lines',
        '@stylistic/quotes',
      ].sort()
    );
  });

  test('has a dabay6/biome-compat block turning every owned rule off', () => {
    const block = biomeCompat.find((c) => {
      return c.name === 'dabay6/biome-compat';
    });

    expect(block).toBeDefined();

    for (const rule of BIOME_OWNED_STYLISTIC_RULES) {
      expect(block!.rules![rule]).toBe('off');
    }
  });

  test('does not disable the kept-on rules', () => {
    const block = biomeCompat.find((c) => {
      return c.name === 'dabay6/biome-compat';
    });

    for (const rule of KEPT_ON) {
      expect(block!.rules![rule]).toBeUndefined();
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- biome-compat`
Expected: FAIL — cannot find module `@/biome-compat.ts`.

- [ ] **Step 3: Write minimal implementation** (`src/biome-compat.ts`)

```ts
import tseslint from 'typescript-eslint';

/**
 * The `@stylistic/*` rules a formatter (Biome) owns — indentation, quotes, line
 * width, spacing. Disabling these lets a Biome-formatted project stop fighting
 * the linter over formatting concerns. The boundary is cross-checked against
 * eslint-config-prettier's disabled-list (reference only — not a dependency, and
 * no Prettier support is implied).
 *
 * Intentionally kept ON (not disabled here): `@stylistic/spaced-comment`,
 * `@stylistic/padding-line-between-statements`,
 * `@stylistic/lines-between-class-members`, `@stylistic/no-floating-decimal`.
 */
export const BIOME_OWNED_STYLISTIC_RULES = [
  '@stylistic/arrow-parens',
  '@stylistic/arrow-spacing',
  '@stylistic/block-spacing',
  '@stylistic/dot-location',
  '@stylistic/eol-last',
  '@stylistic/function-call-argument-newline',
  '@stylistic/function-call-spacing',
  '@stylistic/implicit-arrow-linebreak',
  '@stylistic/indent',
  '@stylistic/linebreak-style',
  '@stylistic/max-len',
  '@stylistic/no-multi-spaces',
  '@stylistic/no-multiple-empty-lines',
  '@stylistic/quotes',
] as const;

/**
 * A flat-config block turning the Biome-owned `@stylistic` rules off. Spread it
 * after the dabay6 presets (flat-config is last-wins) so a Biome-formatted project
 * does not hit unfixable formatting lint errors:
 *
 *   export default [...dabay6.configs.typescript, ...dabay6.configs.biomeCompat];
 */
// tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
// defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
// FlatConfig types in this pinned dependency set. The runtime behavior is identical.
// eslint-disable-next-line @typescript-eslint/no-deprecated
export const biomeCompat = tseslint.config({
  name: 'dabay6/biome-compat',
  rules: Object.fromEntries(
    BIOME_OWNED_STYLISTIC_RULES.map((rule) => {
      return [rule, 'off'] as const;
    })
  ),
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- biome-compat`
Expected: PASS (all three tests).

- [ ] **Step 5: Commit**

```bash
git add src/biome-compat.ts __tests__/biome-compat.test.ts
git commit -m "feat(config): add biomeCompat rule list and off-block"
```

---

### Task 2: `formatter` option on `withBase`

**Files:**
- Modify: `src/types/with-base-options.type.ts`
- Modify: `src/base.ts`
- Test: `__tests__/base.test.ts`

**Interfaces:**
- Consumes: `biomeCompat` from `src/biome-compat.ts`.
- Produces: `withBase({ formatter: 'biome' })` returns a config array that includes the `dabay6/biome-compat` off-block; `withBase()` (no formatter) does not.

- [ ] **Step 1: Write the failing test** — add to `__tests__/base.test.ts` inside the `describe('withBase', …)` block.

```ts
  test('formatter "biome" appends the biome-compat off-block', () => {
    const cfg = withBase({ formatter: 'biome' });

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/quotes'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/max-len'] === 'off' })).toBe(true);
  });

  test('without formatter, stylistic rules are not disabled', () => {
    const cfg = withBase();

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(false);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- base`
Expected: FAIL — `formatter` is not a known option / no block sets `@stylistic/indent` to `'off'`.

- [ ] **Step 3: Write minimal implementation**

In `src/types/with-base-options.type.ts`, add the `formatter` field:

```ts
import type { NamedImportGroup } from './named-import-group.type.ts';

/** Options for {@link withBase}. */
export type WithBaseOptions = {
  /**
   * When set to `'biome'`, disables the `@stylistic/*` rules a formatter owns
   * (indentation, quotes, line width, spacing) so a Biome-formatted project does
   * not hit unfixable formatting lint errors.
   */
  formatter?: 'biome';
  /** Extra `internalPattern` regexes classifying imports as `internal`. */
  internalPatterns?: string[];
  /** Caller-supplied named import groups (scoped pkgs, react, …). */
  namedGroups?: NamedImportGroup[];
};
```

In `src/base.ts`, add the import (alphabetical among the local `./` imports — before `./types/...`):

```ts
import { biomeCompat } from './biome-compat.ts';
```

Add `formatter` to the destructured options:

```ts
export const withBase = ({ formatter, internalPatterns = [], namedGroups = [] }: WithBaseOptions = {}) => {
```

Append the compat block to the end of the existing `tseslint.config(...)` call — add this spread as the final argument, immediately after the `enterprise/base` block object and before the closing `)`:

```ts
    ...(formatter === 'biome' ? biomeCompat : [])
```

So the tail of the `return tseslint.config(` call becomes:

```ts
    {
      // ... existing enterprise/base block ...
      name: 'enterprise/base',
      // ... plugins, rules ...
    },
    ...(formatter === 'biome' ? biomeCompat : [])
  );
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- base`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/types/with-base-options.type.ts src/base.ts __tests__/base.test.ts
git commit -m "feat(config): add formatter:'biome' option to withBase"
```

---

### Task 3: Thread `formatter` through `withTypescript` and `withReact`

**Files:**
- Modify: `src/typescript.ts`
- Modify: `src/react.ts`
- Test: `__tests__/typescript.test.ts`, `__tests__/react.test.ts`

**Interfaces:**
- Consumes: `withBase`'s `formatter` option (Task 2). `WithTypescriptOptions` and `WithReactOptions` already extend `WithBaseOptions`, so `formatter` is already in their types — only runtime threading is needed.
- Produces: `withTypescript({ formatter: 'biome' })` and `withReact({ formatter: 'biome' })` return configs containing the `dabay6/biome-compat` off-block.

- [ ] **Step 1: Write the failing tests**

Add to `__tests__/typescript.test.ts` inside `describe('withTypescript', …)` (`ROOT` is already defined at the top of the file):

```ts
  test('formatter "biome" disables formatter-owned stylistic rules', () => {
    const cfg = withTypescript({ formatter: 'biome', tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/quotes'] === 'off' })).toBe(true);
  });
```

Add to `__tests__/react.test.ts` inside `describe('withReact', …)` (`ROOT` is already defined at the top of the file):

```ts
  test('formatter "biome" disables formatter-owned stylistic rules', () => {
    const cfg = withReact({ formatter: 'biome', tsconfigRootDir: ROOT });

    expect(cfg.some((c) => { return c.rules?.['@stylistic/indent'] === 'off' })).toBe(true);
    expect(cfg.some((c) => { return c.rules?.['@stylistic/quotes'] === 'off' })).toBe(true);
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- typescript react`
Expected: FAIL — no block sets `@stylistic/indent` to `'off'` (formatter not threaded yet).

- [ ] **Step 3: Write minimal implementation**

In `src/typescript.ts`, add `formatter` to the destructured options and pass it into the `withBase(...)` call.

Destructure (add `formatter`):

```ts
export const withTypescript = ({
  formatter,
  internalPatterns = [],
  namedGroups = [],
  tsconfigRootDir = process.cwd(),
}: WithTypescriptOptions = {}) => {
```

Pass it to `withBase` (the existing call is `withBase({ internalPatterns: [...], namedGroups })`):

```ts
  const baseConfig = [
    ...withBase({ formatter, internalPatterns: [...internalPatterns, ...aliases, ...folders, '^#'], namedGroups }),
  ];
```

In `src/react.ts`, add `formatter` to the destructured options and pass it into the `withTypescript(...)` call.

Destructure (add `formatter`):

```ts
export const withReact = ({
  componentLibrary = false,
  formatter,
  internalPatterns = [],
  namedGroups = [],
  tsconfigRootDir = process.cwd(),
}: WithReactOptions = {}) => {
```

Pass it to `withTypescript` (the existing call is `withTypescript({ internalPatterns, namedGroups: [...REACT_GROUPS, ...namedGroups], tsconfigRootDir })`):

```ts
    ...withTypescript({ formatter, internalPatterns, namedGroups: [...REACT_GROUPS, ...namedGroups], tsconfigRootDir }),
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- typescript react`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/typescript.ts src/react.ts __tests__/typescript.test.ts __tests__/react.test.ts
git commit -m "feat(config): thread formatter option through withTypescript and withReact"
```

---

### Task 4: Export `biomeCompat` and add `configs.biomeCompat`

**Files:**
- Modify: `src/index.ts`
- Test: `__tests__/index.test.ts`

**Interfaces:**
- Consumes: `biomeCompat` from `src/biome-compat.ts`.
- Produces: named export `biomeCompat`; `dabay6.configs.biomeCompat` getter returning the `biomeCompat` array.

- [ ] **Step 1: Write the failing test** — add to `__tests__/index.test.ts` inside `describe('plugin index', …)`.

```ts
  test('configs.biomeCompat is a getter returning the biome-compat block', () => {
    const cfg = dabay6.configs!.biomeCompat as Array<{ name?: string; rules?: Record<string, unknown> }>;

    expect(Array.isArray(cfg)).toBe(true);

    const block = cfg.find((c) => {
      return c.name === 'dabay6/biome-compat';
    });

    expect(block!.rules!['@stylistic/indent']).toBe('off');
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- index`
Expected: FAIL — `dabay6.configs.biomeCompat` is undefined.

- [ ] **Step 3: Write minimal implementation** — in `src/index.ts`:

Add the value import alongside the other factory imports (top of file):

```ts
import { biomeCompat } from './biome-compat.ts';
```

Add the re-export alongside the other `export {}` lines:

```ts
export { biomeCompat } from './biome-compat.ts';
```

Add a getter to the `configs` object (alphabetical — before `base`):

```ts
    get biomeCompat() {
      return biomeCompat;
    },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- index`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/index.ts __tests__/index.test.ts
git commit -m "feat(config): export biomeCompat and expose configs.biomeCompat"
```

---

### Task 5: Full gate + README

**Files:**
- Modify: `README.md`
- Modify: `docs/specs/2026-07-02-biome-compat-preset-design.md` (flip `Status:` to `implemented`)

**Interfaces:**
- Consumes: everything from Tasks 1–4.
- Produces: green full gate; documented feature.

- [ ] **Step 1: Run the full gate**

Run: `npm run build && npm run typecheck && npm test && npm run lint`
Expected: all green.

If `typecheck` fails where `biomeCompat` is spread (a known typescript-eslint vs eslint-core FlatConfig type gap in this repo), resolve it the way the repo already does elsewhere — do NOT weaken types broadly. First choice: confirm `biomeCompat` is produced by `tseslint.config(...)` (Task 1) so its element type matches `withBase`'s own `tseslint.config` args; that alone should satisfy the spread. If a residual mismatch remains at the `...(formatter === 'biome' ? biomeCompat : [])` spread, add a narrowly-scoped cast at that spread site with a one-line comment, mirroring the existing `as unknown as` / `eslint-disable` precedents in `src/index.ts` and `src/base.ts`.

- [ ] **Step 2: Document the feature in README**

Add a new section to `README.md` after the custom-rules documentation (search for the rules table / `no-type-suffix-in-name`). Match the surrounding heading style:

```markdown
## Using a formatter (Biome)

If your project uses Biome (or another formatter) for formatting, disable the
`@stylistic/*` rules the formatter owns so the two tools don't fight over
indentation, quotes, line width, and spacing. Two equivalent ways:

**Preset consumers** — append `biomeCompat` after the preset (flat-config is
last-wins):

```js
import dabay6 from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.biomeCompat,
];
```

**Factory consumers** — pass `formatter: 'biome'`:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ formatter: 'biome' });
```

Both disable the same set of formatter-owned rules. Rules that are stylistic but
not formatter-owned (`@stylistic/spaced-comment`,
`@stylistic/padding-line-between-statements`,
`@stylistic/lines-between-class-members`, `@stylistic/no-floating-decimal`) stay
enabled.
```

Note: the triple-backtick fences inside the README block above are literal README content — when editing, keep the nested ```` ```js ```` fences intact.

- [ ] **Step 3: Flip the spec status**

In `docs/specs/2026-07-02-biome-compat-preset-design.md`, change `- **Status:** approved (pre-implementation)` to `- **Status:** implemented`.

- [ ] **Step 4: Re-run the gate**

Run: `npm run lint && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add README.md docs/specs/2026-07-02-biome-compat-preset-design.md
git commit -m "docs(config): document the biome-compat preset and mark spec implemented"
```

---

## Self-Review

**Spec coverage:**
- Canonical list (`BIOME_OWNED_STYLISTIC_RULES`, 14 disabled) → Task 1. ✓
- `biomeCompat` off-block, `dabay6/biome-compat` name → Task 1. ✓
- 4 kept-on rules not disabled → Task 1 test (`does not disable the kept-on rules`). ✓
- `formatter: 'biome'` on `withBase` → Task 2. ✓
- Threading through `withTypescript` + `withReact` → Task 3. ✓
- `export { biomeCompat }` + `configs.biomeCompat` → Task 4. ✓
- Types (`WithBaseOptions.formatter`; inherited by TS/React options) → Task 2 (+ noted in Task 3). ✓
- Default-off safety (rules stay on without `formatter`) → Task 2 test. ✓
- README section + spec status → Task 5. ✓
- Out-of-scope (no Prettier, no dependency, no non-`@stylistic` rules) → respected. ✓

**Placeholder scan:** No TBD/TODO. Every code step shows complete code. The typecheck-fallback note in Task 5 points at concrete existing precedents (`as unknown as` in `index.ts`, `eslint-disable` in `base.ts`) rather than leaving remediation vague. ✓

**Type consistency:** `BIOME_OWNED_STYLISTIC_RULES`, `biomeCompat`, block name `dabay6/biome-compat`, option `formatter: 'biome'`, and the 14/4 rule split are consistent across Tasks 1–5 and match the Global Constraints. ✓
