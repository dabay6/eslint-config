# Biome-compat preset — design

- **Date:** 2026-07-02
- **Repo:** `dabay6/eslint-config`
- **Issue:** #12 — Provide a biome/prettier-compatible preset (disable formatter-owned @stylistic rules)
- **Status:** implemented
- **Version impact:** new exported preset + factory option = `feat` → release-please bumps the minor.

## Problem

Consumers that use a **formatter** (this org uses **Biome**) hit unfixable ESLint
errors because the shared config ships `@stylistic/*` rules that the formatter
also owns (indentation, quotes, line width, spacing). The two tools fight and
there is no "fix" — e.g. `@stylistic/indent` vs Biome on callback bodies inside
ternaries (~104 unfixable violations in the consumer project), `@stylistic/max-len` on long
strings Biome won't break, `@stylistic/quotes` edge cases.

The standard remedy is "formatter owns formatting; disable the overlapping lint
rules" (the `eslint-config-prettier` pattern). Today a **preset** consumer
(`export default [...dabay6.configs.typescript]`) has no clean way to do this — the
only escape hatch is abandoning the one-liner preset for the factory form plus
hand-rolled override blocks. The consumer project currently carries an interim local block
turning off three rules; every Biome consumer will need the same.

## Scope note (relationship to #11)

This is a **focused first slice** of the broader configurability brainstorm
(#11). It deliberately does **not** resolve #11's central question ("should
presets accept options?"). Instead it adds composable building blocks (an
appended preset + a factory option), which is the idiomatic flat-config approach
(`eslint-config-prettier` is spread last). The API pattern chosen here becomes a
precedent #11 can generalize.

## Decisions (from brainstorm)

- **Biome-only.** We only use Biome for formatting; Prettier is out of scope. The
  factory option is `formatter?: 'biome'` (string, single value today — extensible
  without pretending to support Prettier). The preset is named `biomeCompat`
  (matching issue #12's own suggestion).
- **Full formatter-owned set**, not just the three the consumer project tripped. Disabling
  the whole set once prevents a trickle of follow-up "please also disable X"
  issues. The boundary is cross-checked against `eslint-config-prettier`'s
  well-known disabled-list — **reference only, not a dependency**, and no Prettier
  support is implied.
- **Two surfaces, one source of truth.** An appended preset
  (`dabay6.configs.biomeCompat`) serves preset consumers (the blocked group); a
  factory option (`formatter: 'biome'`) serves factory consumers. Both consume a
  single hardcoded rule-name list so the set is defined exactly once.

## The canonical rule list

The config ships 18 `@stylistic/*` rules, all set in `withBase`'s
`enterprise/base` block (`src/base.ts`). Classification:

- **Disable (formatter-owned):** `@stylistic/arrow-parens`,
  `@stylistic/arrow-spacing`, `@stylistic/block-spacing`,
  `@stylistic/dot-location`, `@stylistic/eol-last`,
  `@stylistic/function-call-argument-newline`, `@stylistic/function-call-spacing`,
  `@stylistic/implicit-arrow-linebreak`, `@stylistic/indent`,
  `@stylistic/linebreak-style`, `@stylistic/max-len`,
  `@stylistic/no-multi-spaces`, `@stylistic/no-multiple-empty-lines`,
  `@stylistic/quotes`
- **Keep (not disabled):** `@stylistic/spaced-comment` (comment-content
  convention), `@stylistic/padding-line-between-statements` (blank-line policy a
  formatter does not insert), and — by explicit decision —
  `@stylistic/lines-between-class-members` and `@stylistic/no-floating-decimal`.
  The last two are borderline against `eslint-config-prettier`'s list, but the
  team has chosen to keep them enabled; the Biome-compat layer leaves them on.

This yields **14 disabled** and **4 kept** `@stylistic` rules.

## Components

### `src/biome-compat.ts` (new)

- `BIOME_OWNED_STYLISTIC_RULES: string[]` — the hardcoded list above (single
  source of truth).
- `biomeCompat` — a flat-config array with one block:
  `[{ name: 'dabay6/biome-compat', rules: Object.fromEntries(BIOME_OWNED_STYLISTIC_RULES.map((r) => [r, 'off'])) }]`.

### `src/base.ts` (modify)

- `withBase` accepts `formatter?: 'biome'`. When `formatter === 'biome'`, append
  `...biomeCompat` to the end of its returned config array. **Ordering:**
  `@stylistic` rules are set **only** in the `enterprise/base` block, so the
  appended off-block reliably overrides them (flat-config last-wins), and the
  later ts/react blocks never touch `@stylistic`.

### `src/typescript.ts` (modify)

- `withTypescript` destructures `formatter` and passes it through to its
  `withBase({ ... })` call.

### `src/react.ts` (modify)

- `withReact` destructures `formatter` and passes it through to its
  `withTypescript({ ... })` call.

### `src/index.ts` (modify)

- `export { biomeCompat } from './biome-compat.ts';`
- Add `configs.biomeCompat` (getter returning the `biomeCompat` array), alongside
  the existing `base`/`react`/`tailwind`/`typescript` getters.

### Types

- `WithBaseOptions` (`src/types/with-base-options.type.ts`): add
  `formatter?: 'biome'` with a doc comment.
- `WithTypescriptOptions` and `WithReactOptions` already extend `WithBaseOptions`
  transitively, so they inherit `formatter`; only the runtime threading (above)
  is needed.

## Consumer usage

```js
// Preset consumer (previously blocked):
import dabay6 from '@dabay6/eslint-config';
export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.biomeCompat,   // last-wins: formatter-owned @stylistic rules off
];

// Factory consumer:
import { withTypescript } from '@dabay6/eslint-config';
export default withTypescript({ formatter: 'biome' });
```

## Tests

`__tests__/biome-compat.test.ts` (new) plus additions to existing config tests:

- **`biomeCompat` shape:** the exported array has a `dabay6/biome-compat` block whose
  `rules` set every rule in `BIOME_OWNED_STYLISTIC_RULES` to `'off'`, and does
  **not** contain any of the 4 kept rules (`spaced-comment`,
  `padding-line-between-statements`, `lines-between-class-members`,
  `no-floating-decimal`).
- **`withBase({ formatter: 'biome' })`:** resulting config turns the
  formatter-owned rules off (assert a couple: `@stylistic/indent`,
  `@stylistic/quotes`, `@stylistic/max-len`).
- **`withTypescript({ formatter: 'biome' })`** and
  **`withReact({ formatter: 'biome' })`:** same — proves threading works at both
  hops.
- **Default (no `formatter`):** those rules remain `'error'` (compat block
  absent) — guards against accidental always-on.

## Docs

README gains a "Using a formatter (Biome)" section showing both the
appended-preset and the factory-option forms, and noting it lets the consumer project drop
its interim local `biome-format-compat` override block.

## Out of scope

- Prettier support / any Prettier dependency.
- The broader "presets accept options" question (#11).
- Touching non-`@stylistic` rules.

## Acceptance

- `dabay6.configs.biomeCompat` and `formatter: 'biome'` both turn the full
  formatter-owned `@stylistic` set off; kept rules stay on; default behavior
  unchanged.
- Threading works through `withBase`, `withTypescript`, and `withReact`.
- Full gate (build + typecheck + tests + lint) green.
