# Zod schema rules + `eslint-plugin-zod` adoption — design

**Date:** 2026-07-14
**Status:** Approved — implemented (see `docs/plans/2026-07-14-zod-schema-rules.md`)
**Package:** `@dabay6/eslint-config`

## Summary

Extend the package's Zod support along two independent tracks:

1. **dabay6 file-organization rules** (in-house custom rules, always-on): two new
   rules that enforce where `.schema.ts` files live and stop inferred types from
   leaking out of private helper schemas.
2. **Authoring-style rules** (external, opt-in): adopt `eslint-plugin-zod` via a
   new `withZod()` factory / `dabay6.configs.zod` preset, with a curated,
   version-gated rule set.

The split follows a clear ownership line: **dabay6 custom rules own file
organization** (repo conventions no external plugin can know), and
**`eslint-plugin-zod` owns authoring style** (general Zod best practice — ~38
rules already covering `no-any-schema`, `require-error-message`, `prefer-meta`,
the v3→v4 deprecation family, etc.). We do not reimplement what the plugin
already does.

## Context

Existing schema-related rules (all always-on in `withTypescript`, keyed off the
`…Schema` naming suffix):

- `no-schema-outside-schema-file` — a `…Schema` const must live in a `.schema.ts` file.
- `schema-one-per-file` — at most one **exported** `…Schema` per `.schema.ts` file.
- `schema-exports` — shared helper both rules use to walk `…Schema` exports.

Relevant sibling rules mirrored by this work:

- `type-file-in-types-folder` — a `.type.ts` file must live under a `types/` folder (template for the new folder rule).
- `no-type-outside-type-file` — **deliberately exempts `.schema.ts`** as the "Zod `z.infer` allowance" (`src/rules/no-type-outside-type-file.ts:24`). This exemption is the loophole the new leak rule constrains.

### The triggering case

`F:\dabay6direct\tools\tasks\packages\core\src\core\task\task-meta.schema.ts`
exports **one** schema (`TaskMetaSchema`) but also exports `TaskSafety` and
`TaskConfirm` — inferred types of **private** helper schemas
(`TaskSafetySchema`, `TaskConfirmSchema`). Nothing flags this today: the private
schemas evade `schema-one-per-file` (it counts only exported schemas), and the
type exports ride the `.schema.ts` exemption in `no-type-outside-type-file`.

### Zod version landscape (informs the opt-in wiring)

| Project | Zod version | Major |
|---|---|---|
| `hsp-dev-os/cli` | 4.4.3 | v4 |
| `tools/tasks` (core) | 4.4.3 | v4 |
| `datastream/clients` | 4.4.3 (catalog) | v4 |
| `react/components` | 3.25.67 | v3 |
| `studio/ui` | 3.23.8 | v3 |

Three active projects on v4; two v3 projects that are older and winding down (no
updates currently planned). v4 is the primary target; v3 is supported via a
version arg.

## Decisions (locked during brainstorm)

- Scope: both tracks — new custom rules **and** adopt `eslint-plugin-zod`.
- Leak rule formulation: **an exported inferred type must come from an exported schema** (not the ">1 exported inferred type" threshold — the invariant also catches a single leaked type).
- Plugin wiring: **fully opt-in `withZod()` factory** (not baked into `withTypescript`).
- Custom file-org rules placement: **always-on in `withTypescript`**, alongside the existing two.
- Curation: **correctness core (both versions) + v4 layer gated behind `version: 4`**; skip pure-style rules that overlap existing dabay6/biome formatting.
- `withZod()` `version` default: **`4`**.
- `consistent-schema-var-name`: **adopt, configured to enforce the `…Schema` suffix** (closes the real gap where an unsuffixed schema evades the existing custom rules).

## Part 1 — Custom rule: `schema-file-in-schemas-folder` (always-on)

Near-exact mirror of `type-file-in-types-folder`.

- **Applies to:** `*.schema.ts` files only (early-return otherwise).
- **Enforces:** the file must live under a `schemas/` directory at any depth
  (`schemas/task/`, `core/schemas/`, … all pass). Reports once on the `Program` node.
- **Anchoring:** path relative to `context.cwd`; a `schemas/` folder above the
  checkout cannot spuriously satisfy the rule (matches the types-folder rule).
- **Message:** e.g. "A `.schema.ts` file must live under a `schemas/` folder (any depth); move it into a `schemas/` directory."
- **Wiring:** registered in `src/plugin.ts`; `'error'` in the `dabay6/typescript`
  block. Following the `type-file-in-types-folder` precedent, **not** disabled in
  the tests block.
- **Migration:** flags every current schema file (none live in a `schemas/`
  folder today). Intended; documented in CHANGELOG.

## Part 2 — Custom rule: `no-inferred-type-from-private-schema` (always-on)

- **Applies to:** `*.schema.ts` files only.
- **Enforces:** a **top-level exported** type alias whose value is
  `z.infer<typeof X>` (also `z.output<…>` / `z.input<…>`) is reported when `X`
  is **not** an exported const in the same file.
- **Effect:** combined with `schema-one-per-file` (one exported schema max), the
  only exported inferred type permitted is the one belonging to the file's
  single public schema. Private helper schemas stay fully private — schema and
  type both.
- **AST shape:** visit `TSTypeAliasDeclaration` that is top-level and exported;
  detect a type value of `TSTypeReference` to `z.infer` / `z.output` / `z.input`
  with a `typeof X` argument; resolve `X` against the set of exported const
  bindings in the file; report if absent.
- **Interaction:** the `.schema.ts` exemption in `no-type-outside-type-file`
  stays; this rule constrains what that exemption permits.
- **Wiring:** registered in `src/plugin.ts`; `'error'` in `dabay6/typescript`;
  disabled in the tests block alongside `no-schema-outside-schema-file`.
- **Migration:** flags `task-meta.schema.ts` (`TaskSafety`, `TaskConfirm`) — the
  fix is to move `TaskSafetySchema` / `TaskConfirmSchema` into their own
  exported `.schema.ts` files. Low blast radius today.

**Message:** e.g. "Exported type `{{name}}` is inferred from a schema that isn't
exported; export the schema (moving it to its own `.schema.ts` file) or drop the
type export."

## Part 3 — `withZod()` factory + `dabay6.configs.zod` preset (opt-in)

- **New file** `src/zod.ts` exporting `withZod(options)`; options type at
  `src/types/with-zod-options.type.ts`.
- **Dependency:** add `eslint-plugin-zod` as a direct dependency (as with the
  other plugins). It declares `zod@^4` as an optional peer and does not import
  Zod at runtime.
- **Options:** `{ version?: 3 | 4; overrides?: Record<string, …> }`,
  **default `version: 4`**.
- **Preset:** `dabay6.configs.zod = withZod()` (v4). Exported from `src/index.ts`
  alongside `withZod`. Consumers spread it explicitly:
  `export default [...dabay6.configs.typescript, ...dabay6.configs.zod]`. Added to the
  README presets table with a usage snippet and the `version` option documented.
- **Scope:** the config block targets `**/*.{ts,tsx,cts,mts}`. Rules only match
  `z.*` usage, so non-Zod files are unaffected.

### Rule buckets

Strategy is fixed here; exact final assignment (bucket membership, `error` vs
`warn`) is confirmed in the implementation plan against each rule's docs.

**Correctness core — on for both versions, `error`:**
`no-any-schema`, `no-unknown-schema`, `require-error-message`,
`no-optional-and-default-together`, `no-throw-in-refine`,
`no-duplicate-schema-methods`, `no-empty-custom-schema`, `no-coerce-boolean`,
`require-brand-type-parameter`, `consistent-schema-output-type-style` (→ `z.infer`),
`consistent-schema-var-name` (→ **enforce the `…Schema` suffix**).

**v4 layer — added only when `version: 4`:**
`prefer-meta`, `prefer-meta-last`, `no-native-enum`, `prefer-loose-object`,
`prefer-strict-object`, `prefer-top-level-string-formats`,
`no-string-schema-with-uuid`, the `no-number-schema-with-*` deprecation family,
`no-promise-schema`, `no-schema-with-is-nullable`, `no-schema-with-is-optional`,
`prefer-enum-over-literal-union`, `prefer-tuple-over-array-length`,
`no-transform-in-record-key`, `no-unnecessary-readonly`,
`prefer-string-schema-with-trim`, `prefer-trim-before-string-length-checks`,
`array-style`, `consistent-object-schema-type`. For `version: 4` the plan may
use the plugin's `configs.recommended` as the baseline, minus dabay6 conflicts.

**Skip (evaluate in plan):** `consistent-import` / `consistent-import-source`
(dabay6 already owns import ordering via perfectionist — avoid conflict),
`schema-error-property-style` (pure style).

## Part 4 — Compatibility & risks (validation gates in the plan)

1. **ESLint 10 compatibility is not documented.** First implementation step:
   install `eslint-plugin-zod`, run against this repo's ESLint 10.6, confirm no
   peer/loader errors. If incompatible, stop and reassess — the `withZod` track
   is gated on this; the two custom rules (Parts 1–2) are unaffected.
2. **`consistent-schema-var-name` option shape** for suffix enforcement is
   unconfirmed from the README — confirm the exact option key from the rule's
   source/docs during implementation.
3. **v3 correctness-core validation:** the plugin is authored for v4; confirm
   each "core" rule is genuinely API-agnostic. Any that secretly assume v4 are
   dropped from the v3 set.

## Part 5 — Testing & versioning

- **Tests (vitest + `RuleTester`):** valid/invalid cases for both new custom
  rules, mirroring existing `__tests__` patterns. A smoke test that `withZod()`
  returns a config array, `version: 4` includes the v4 rules, and `version: 3`
  does not.
- **Versioning:** the two always-on error rules introduce new lint failures for
  consumers. Consistent with how this repo ships rule additions
  (`feat:` → minor via release-please), with an **"action required"** migration
  note in the CHANGELOG. (Revisit if a major is preferred.)

## Out of scope

- Migrating existing consumer projects into `schemas/` folders (the rule flags
  them; the moves happen per-project).
- Adopting `eslint-plugin-zod-mini` / `eslint-plugin-zod-core`.
- Any change to the existing `no-schema-outside-schema-file` / `schema-one-per-file`
  / `schema-exports` behavior.
