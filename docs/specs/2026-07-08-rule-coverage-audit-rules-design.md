# Rule-coverage audit rules (#30, #32, #33, #34) — design

- **Status:** Approved design, pending implementation
- **Issues:** #30, #32, #33, #34 (the "2026-07-07 rule-coverage audit" group)
- **Date:** 2026-07-08
- **Repo:** `@dabay6/eslint-config`

## Summary

The 2026-07-07 rule-coverage audit surfaced six follow-up issues. Four of them —
#30, #32, #33, #34 — are cohesive: each is a lint-rule addition/extension wired
into the `withTypescript`/`withReact` presets, implemented via the established
pattern (rule module in `src/rules/`, registration in `src/plugin.ts`, preset
wiring, `RuleTester` unit test + preset assertion). This spec covers all four as
a single implementation effort.

The remaining two audit-adjacent issues are **out of scope** and each gets its
own cycle: **#31** (a config-API option for a per-file-subset secondary tsconfig
`project` — a different layer, not a lint rule) and **#37** (architectural
boundaries Phase 2 — a large feature explicitly deferred to its own design spec).

Ships as **v4.0.0** (breaking — introduces new `error`-level rules). Same
rationale as the v3 audit spec (`2026-07-05-dabay6-convention-eslint-rules-design.md`):
The consumer project is effectively the only consumer and absorbs the surfaced violations
forward; future adopters absorb theirs on adoption.

## Non-goals

- **#31** and **#37** — separate spec/plan/execute cycles.
- The consumer project violation sweep that the new errors will surface (a downstream
  effort in that repo, sized against the real violation counts).
- #34's "props fields JSDoc'd in library packages" sub-item — deferred (see
  #34.4 below). It is library-conditional, overlaps #30's JSDoc work, and the
  issue itself marks it splittable.

## The changes

### #34 — four new custom rules

All four scope by **file class** (mirroring the existing `.schema.ts`↔`Schema`
and `.type.ts` pairings) rather than trying to detect schemas/props/types
structurally in arbitrary files. This keeps each rule small, unambiguous, and
false-positive-free.

#### #34.1 — `dabay6/no-schema-outside-schema-file` (error; off in tests)
The inverse of the existing `schema-one-per-file`. In any file **not** ending in
`*.schema.ts`, flag a top-level `…Schema`-suffixed exported const (reusing the
same `Schema` suffix match `schema-one-per-file` uses). Directs the author to
move the schema into its own `.schema.ts` file.

- **Scope:** top-level `ExportNamedDeclaration` → `VariableDeclaration`
  declarators whose `id.name` ends in `Schema`.
- **Exempt:** `*.schema.ts` (the target). Off in the shared test-file block
  (test mocks legitimately define inline schemas), matching how
  `no-type-outside-type-file` is disabled there.

#### #34.2 — `dabay6/type-file-in-types-folder` (error)
`no-type-outside-type-file` enforces the type-file *extension* (`.type.ts`);
this enforces the type-file *folder*. A `*.type.ts` file must have a `types`
directory **somewhere in its ancestor path** (any depth) — not necessarily its
immediate parent, so nested grouping under `types/` is allowed.

- `src/types/apostrophe.type.ts` ✓
- `src/types/math/abs.type.ts` ✓ (nested grouping)
- `src/types/literals/all.type.ts` ✓
- `src/components/foo.type.ts` ✗ (no `types/` ancestor)

- **Implementation:** split `context.filename` on `/` and `\\`, drop the
  basename, and check whether any remaining segment is exactly `types`. If none
  is, report once on the `Program` node.
- **Scope:** files ending in `.type.ts` only. (Verified against
  `<consumer>/packages/core/src/types`, which nests `.type.ts` files
  under `types/math/` and `types/literals/`.)

#### #34.3 — `dabay6/hook-naming` (error)
Active only in `*.hook.ts` files. Two independent checks:

- **`filenameContainsUse`:** the filename segment before `.hook.ts` must not
  contain `use` (case-insensitive). The `.hook.ts` suffix already marks the file
  as a hook, so `useAuth.hook.ts` is redundant → should be `auth.hook.ts`.
- **`exportNotUsePrefixed`:** a top-level **exported** function declaration or
  `const`-assigned arrow/function-expression must be `use`-prefixed
  (`/^use[A-Z]/`, reusing the `isHookName` shape from `named-hook-return-type`).
  Non-function exports (types, constants) in a `.hook.ts` file are not flagged.

- **Test files:** stays **on** (test files are not `*.hook.ts`, so this is moot
  in practice; kept on for consistency with other filename-scoped rules).

#### #34.4 — `dabay6/props-name-suffix` (error; off in tests)
Active only in `*.props.ts` files (already a recognized file class — it is
exempted in `no-type-outside-type-file`). A top-level **exported** `type` or
`interface` name must end in `Props`.

- **Scope:** top-level exported `TSTypeAliasDeclaration` /
  `TSInterfaceDeclaration` in `*.props.ts` files.
- **Deferred sub-item:** "props fields JSDoc'd in library packages" is NOT built
  here (see Non-goals). A note will be left on #34.

### #33 — `dabay6/no-children-prop` (error, `withReact`)
A tiny rule: report a `JSXAttribute` whose name is `children` (passing children
as a JSX prop instead of nesting them). Custom rather than pulling in
`eslint-plugin-react` for one rule — keeps the dependency surface small (only
`react-refresh` + `testing-library` today).

- **Scope:** `JSXAttribute` with `name.name === 'children'`.
- **Wiring:** the `dabay6/react` block in `src/react.ts` (`**/*.tsx`).

### #32 — `@typescript-eslint/naming-convention` (stock, `withTypescript`)
Enforce the consumer project TS naming conventions via the stock rule, carefully
scoped to avoid noise:

```
'@typescript-eslint/naming-convention': ['error',
  { selector: 'typeLike',   format: ['PascalCase'] },
  { selector: 'enumMember', format: ['PascalCase'] },
  { selector: 'variable',   format: ['camelCase', 'PascalCase', 'UPPER_CASE'], leadingUnderscore: 'allow' }]
```

- `typeLike` + `enumMember` → `PascalCase` are the issue's firm requirements.
- The `variable` arm is deliberately multi-format + underscore-tolerant: it
  catches genuine offenders (e.g. `snake_case`) without fighting PascalCase
  React components, `…Schema` consts, or `UPPER_CASE` constants — the noise the
  issue warns about.
- These selectors are syntactic (no type information required), so the rule can
  stay on everywhere; no test-file exemption needed.

### #30 — extend `require-jsdoc-*` to types, schemas, and constants
Extend the shared classifier in `src/rules/jsdoc-classify.ts` so the two
existing JSDoc rules cover more declaration kinds, routed by tier to honor the
approved severity split (types/interfaces/schemas at `error`; plain
constants/variables at `warn`).

**New / extended helpers in `jsdoc-classify.ts`:**
- `isDocumentableDeclaration(node)` — true for top-level `TSTypeAliasDeclaration`,
  top-level `TSInterfaceDeclaration`, and top-level `VariableDeclarator` with a
  **non-function** init (function inits remain handled by the existing
  `isDocumentableFunction`).
- `isSchemaConst(node)` — a `VariableDeclarator` whose `id.name` ends in
  `Schema` (consistent with #34.1 / `schema-one-per-file`).
- Extend `isPublic` (and the JSDoc-anchor resolution) to handle exported
  `TSTypeAliasDeclaration` / `TSInterfaceDeclaration` (exported when the parent
  is `ExportNamedDeclaration`).

**Routing (mutually exclusive — each node matches exactly one tier):**
- **`require-jsdoc-public` (error)** — fires on missing JSDoc for: exported
  functions/methods (existing) **plus** exported type aliases, exported
  interfaces, and exported `…Schema` consts.
- **`require-jsdoc-internal` (warn)** — fires on missing JSDoc for: non-exported
  functions/methods (existing), non-exported types/interfaces/schema-consts,
  **and all plain (non-schema) top-level constants/variables, whether exported
  or not** (the high-noise "adoption" arm the issue flags, kept at `warn`).

**Severity summary for #30:**

| Declaration | Exported | Non-exported |
|---|---|---|
| function / method | error (existing) | warn (existing) |
| type alias / interface | error | warn |
| `…Schema` const | error | warn |
| plain const / variable | warn | warn |

Both rules already guard with `!hasJsDoc` and are already `off` in the shared
test-file block — no test-file change needed. Mutual exclusivity is enforced by
the internal rule explicitly excluding what the public rule catches, so no node
is double-reported.

## Rule naming & wiring summary

| Issue | Rule | Preset | Severity | Off in tests? |
|---|---|---|---|---|
| #34.1 | `dabay6/no-schema-outside-schema-file` (new) | `withTypescript` | error | yes |
| #34.2 | `dabay6/type-file-in-types-folder` (new) | `withTypescript` | error | no |
| #34.3 | `dabay6/hook-naming` (new) | `withTypescript` | error | no |
| #34.4 | `dabay6/props-name-suffix` (new) | `withReact` | error | yes |
| #33 | `dabay6/no-children-prop` (new) | `withReact` | error | no |
| #32 | `@typescript-eslint/naming-convention` (stock) | `withTypescript` | error | no |
| #30 | `require-jsdoc-public` / `-internal` (extended) | `withTypescript` | error / warn | yes (already) |

New rules are registered in `src/plugin.ts`. `no-schema-outside-schema-file` and
`props-name-suffix` are added to the existing test-file `off` block (in
`src/typescript.ts` and, for the React one, the appropriate `withReact` test
block or shared block).

## Testing

- Each new rule: a `RuleTester` unit test (`__tests__/<rule>.test.ts`) with
  valid + invalid + **exemption** fixtures. Key exemption cases:
  - `no-schema-outside-schema-file`: a `…Schema` const in a `.schema.ts` file is
    valid; a non-`Schema` const anywhere is valid; a `…Schema` const in `foo.ts`
    is invalid.
  - `type-file-in-types-folder`: `types/math/x.type.ts` and `types/x.type.ts`
    valid; `components/x.type.ts` invalid; non-`.type.ts` files unaffected.
  - `hook-naming`: `auth.hook.ts` exporting `useAuth` valid;
    `useAuth.hook.ts` invalid (filename); `auth.hook.ts` exporting `getAuth`
    invalid (export); non-`.hook.ts` files unaffected.
  - `props-name-suffix`: `foo.props.ts` exporting `FooProps` valid; exporting
    `Foo` invalid; non-`.props.ts` files unaffected.
  - `no-children-prop`: `<Foo>bar</Foo>` valid; `<Foo children={x} />` invalid.
- #30: extend `require-jsdoc-public.test.ts` / `require-jsdoc-internal.test.ts`
  with the new declaration kinds and the tier routing (exported type = error;
  exported plain const = warn; documented cases pass).
- #32: assert via a preset test that the rule is wired with the three selectors.
- Preset tests (`typescript-preset.test.ts` / `react.test.ts`): assert every new
  rule is wired at the severity in the table above.
- Package gate green: `typecheck`, `lint`, `test`, `build`.

## Release

Ships as **v4.0.0**. Commits carry `feat!:`/`BREAKING CHANGE:` markers so
release-please cuts the major. **Verify the major bump actually fires** — prior
releases have misfired on non-linear history; if release-please proposes
anything below 4.0.0, force it with a `Release-As: 4.0.0` commit. Update the
README (new rules in the rule list + preset descriptions) and add a
`docs/migrations` note documenting the six rule changes.

## Open items (pin during planning)

- `hook-naming` export check: confirm behavior when a `.hook.ts` file exports
  multiple functions, or a non-hook helper alongside the hook — decide whether
  every exported function must be `use`-prefixed or only a "primary" one. (Lean:
  every exported function/arrow must be `use`-prefixed; a helper should not be
  exported from a `.hook.ts` file.)
- `no-schema-outside-schema-file`: confirm whether `z.object(...)`-initialized
  consts that do **not** carry the `Schema` suffix should be caught. (Lean: no —
  match on the `Schema` suffix only, consistent with the rest of the config;
  a mis-named schema const is a separate naming concern.)
- `type-file-in-types-folder`: confirm the required segment is exactly `types`
  (not `type`, and case-sensitive).
