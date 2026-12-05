# Per-consumer configurability — design

- **Date:** 2026-07-03
- **Repo:** `dabay6/eslint-config`
- **Issue:** #11 — Brainstorm: make the factory/preset configs more configurable per-consumer
- **Status:** implemented (2026-07-07). Design approved in the #11 brainstorm; the deliverable of #11 was this doc + the implementation plan (`docs/plans/2026-07-03-per-consumer-configurability.md`). The follow-up implementation (all three slices — `overrides`/`idLength`/`unsafe`/`testFiles` options plus the `disableUnsafe`/`relaxTests` blocks and the discoverable typed `configs`) has since shipped.

## Problem

A consumer using the **preset** form (`export default [...dabay6.configs.typescript]`)
has no clean way to tune the shared config: the presets are pre-built arrays, and
the only escape hatch today is dropping to the factory form
(`withTypescript({ ... })`) and hand-layering override blocks. Common per-consumer
deviations — `id-length` exceptions, turning off the `no-unsafe-*` family,
test-file exemptions, one-off rule-severity changes — get copy-pasted into each
consumer's `eslint.config.mjs` instead of being first-class, discoverable options.
The consumer project adoption (#378 Project 2) hit all of these.

## Mechanism (decided)

**Factories + appended blocks** (consistent with the #12 `biomeCompat` slice):

- **Factories** (`withBase`/`withTypescript`/`withReact`) are the typed-options
  surface.
- **Presets** (`dabay6.configs.*`) stay zero-config defaults.
- **Named appended blocks** (like `biomeCompat`) serve preset (one-liner)
  consumers, who compose them after the spread.
- Presets are **not** parameterized, and we do **not** read consumer `settings`
  from the flat config (the `eslint-plugin-boundaries` precedent raised in the
  issue) — see Rejected alternatives.

### Discoverability (hard requirement)

The whole point of typed options over a raw `settings` map or copy-paste is
IntelliSense + JSDoc. This is a binding requirement, not a nicety:

- **Factory options** already surface today (the `.d.ts` types each factory as
  `(opts?: WithXOptions) => …` and every option field carries JSDoc). Every new
  option below MUST carry a JSDoc comment.
- **Appended blocks** are NOT discoverable today: the default export is typed
  `declare const plugin: ESLint.Plugin`, whose `configs` is a loose
  `Record<string, …>` (a side effect of the `as unknown as ESLint.Plugin` cast in
  `src/index.ts`). So `dabay6.configs.` does not autocomplete named blocks or show
  their docs. The implementation MUST fix this by:
  1. Exposing every block as a **named export** (e.g. `biomeCompat` already is) so
     `import { disableUnsafe } from '@dabay6/eslint-config'` autocompletes
     and hovers show JSDoc.
  2. Typing the default export's `configs` (and any new namespace) with
     **named, JSDoc'd members** — replacing the blanket `as unknown as
     ESLint.Plugin` with a member-preserving typed shape (a scoped cast on the
     `configs` value only, so the members keep their types) — so
     `dabay6.configs.` also autocompletes with docs. The cross-package type gap is
     resolved at that boundary, not by erasing member types.

## New typed factory options

All are optional, backward-compatible (defaults preserve current behavior), and
JSDoc'd. They extend the existing `WithBaseOptions → WithTypescriptOptions →
WithReactOptions` chain, so React inherits all of them.

### `overrides?: Linter.RulesRecord` (base-level)

A rules map merged as the **final** config block (`name: 'dabay6/overrides'`),
last-wins — the universal, typed escape hatch for arbitrary rule-severity changes.

- **Ordering rule:** the block must be the last element of the array the consumer
  receives. The factory the consumer *calls* owns the final `dabay6/overrides` block;
  inner factory calls do NOT re-append it. Concretely: `withTypescript`/`withReact`
  do **not** pass `overrides` down to their inner `withBase`/`withTypescript`
  call — each destructures `overrides` and appends its own final block after all
  other blocks (same discipline the `formatter`/`biomeCompat` slice established,
  but appended strictly last).

### `idLength?: { exceptions?: string[]; min?: number }` (base-level)

Merges into the base `id-length` rule. Defaults preserve today's
`{ exceptions: ['_', 'a', 'b', 'e', 'g', 'i', 'r'], min: 2 }`; consumer values
extend/replace per field (recommended: `exceptions` is concatenated onto the
default set; `min` overrides). The exact merge semantics (concat vs replace for
`exceptions`) are pinned in the implementation plan.

### `unsafe?: boolean` (TS-level, default `true`)

When `false`, turns the entire `@typescript-eslint/no-unsafe-*` family off in one
flag: `no-unsafe-argument`, `no-unsafe-assignment`, `no-unsafe-call`,
`no-unsafe-member-access`, `no-unsafe-return`. Tedious to express via a raw
`overrides` map; the consumer project needed exactly this.

### `testFiles?: { globs?: string[]; off?: string[] }` (TS-level)

Extends the internal `dabay6/tests` config block:

- `globs` — extra test-file globs appended to the block's `files` (defaults:
  `**/__tests__/**/*.{ts,tsx}`, `**/*.test.{ts,tsx}`, `**/*.e2e.{ts,tsx}`).
- `off` — extra rule names set to `'off'` in test files, merged onto the block's
  existing test exemptions.

## New appended blocks (named exports + `dabay6.configs.*` members)

Fixed, zero-config bundles for preset consumers who can't pass factory options.
Each is a named export AND a JSDoc'd `configs` member, mirroring `biomeCompat`.

- **`disableUnsafe`** — the `no-unsafe-*` family off (block form of `unsafe: false`),
  driven by the same canonical family list as the `unsafe` option (single source
  of truth, mirroring how `biomeCompat` shares `BIOME_OWNED_STYLISTIC_RULES`).
- **`relaxTests`** — a fixed bundle of common test-file exemptions, scoped to the
  default test globs. Exact rule list pinned in the implementation plan (candidates
  from the consumer project: the `no-unsafe-*` family, `id-length`, `@typescript-eslint`
  strictness that is noisy in tests). This is the zero-config counterpart to
  `testFiles`.
- (`biomeCompat` already shipped — the precedent this generalizes.)

Preset consumers needing a one-off tweak still just append a native flat-config
`{ rules: { … } }` block after the spread; the docs will show this so we don't
grow a block per rule.

## Interaction with other issues

- **#6 `descriptive-generic-name`** (merged, 1.2.0): generics are now descriptive
  (≥3 chars, PascalCase), so `idLength`'s defaults no longer need single-letter
  exemptions for type parameters — the default exception list stays as-is for
  ordinary identifiers.
- **#7 ESLint 10** (last): options typed against `Linter.RulesRecord` stay
  forward-compatible; re-verify the merge/ordering behavior when the eslint-10
  bump lands.
- **#12 `biomeCompat`** (merged): the pattern (shared canonical list + named
  export + `configs` member) is the template for `disableUnsafe`/`relaxTests` and
  for the `configs` typing fix.

## Rejected alternatives

- **Parameterizing the presets** (`dabay6.configs.typescript({...})`): changes the
  preset API shape (getters returning arrays), duplicates the factory options
  surface, and isn't needed — appended blocks + native trailing `{ rules }` blocks
  cover preset consumers.
- **Reading consumer `settings` from the flat config** (à la
  `eslint-plugin-boundaries`): rejected precisely because it forfeits IntelliSense
  + JSDoc. Explicit typed options are the whole value proposition here.

## Implementation scope & slicing

This design is sizeable; implementation (a separate effort, not part of #11) can
be sliced:

1. **Discoverability foundation + `overrides`:** fix the `configs` typing
   (named members + JSDoc), add the `overrides` option end-to-end. Establishes the
   pattern and the escape hatch.
2. **`idLength` + `unsafe` + `disableUnsafe`:** the two most-requested knobs and
   the first family block.
3. **`testFiles` + `relaxTests`:** test-file configurability and its block.

Each slice ships with factory + preset tests (mirroring the `biomeCompat` test
shape) and README docs, behind the full gate.

## Acceptance (of this design)

- Mechanism, option set, block set, discoverability requirement, rejected
  alternatives, and cross-issue interactions are captured.
- An implementation plan follows (may be authored per-slice).
- No code lands under #11.
