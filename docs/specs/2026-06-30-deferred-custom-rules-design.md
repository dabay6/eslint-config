# Deferred type-hygiene custom rules — design

- **Date:** 2026-06-30
- **Repo:** `dabay6/eslint-config`
- **Issue:** #2 — Add deferred type-hygiene custom rules
- **Status:** implemented
- **Version impact:** five new rules = `feat` → release-please bumps **1.0.0 → 1.1.0**.

## Problem

The package shipped at 1.0.0 with three custom rules (`no-inline-object-type`,
`one-type-per-type-file`, `no-exported-type-outside-type-file`). The design
brainstorm surfaced five more mechanically-checkable conventions from
`rules/typescript.md` + `rules/react.md` (the consumer project) with no stock-plugin
equivalent. They were deferred from 1.0.0 and tracked in issue #2. This adds
them.

## Decisions (from brainstorm)

- All five ship in this package's `eslint/`-style `src/rules/` directory, each a
  `RuleModule` with a RuleTester suite, exported from the plugin and wired at
  `error` in the appropriate factory.
- **Wired at `error`** (consistent with the existing three). This is potentially
  breaking for *consumers* on upgrade, but they opt in by bumping the version;
  per-repo violations are fixed during each repo's adoption. The package's own
  source stays clean of all five (verified: no `…Type` names, no `.d.ts` outside
  `typings/`, no `.schema.ts`, no `.tsx`/hooks).
- **`no-type-suffix-in-name` takes a per-project `allow` rule option** (exact
  type names) instead of a hardcoded allowlist — so a project that legitimately
  declares `MimeType`/`ContentType` exempts it in its own `eslint.config.mjs`
  with no plugin change or version bump. Default allowlist is empty (strict).

## The five rules

### 1. `no-type-suffix-in-name` (→ `withTypescript`)

Source: `rules/typescript.md` §Naming — "Type names must not contain the word
`Type` … `Option` not `OptionType`."

- **Reports:** a top-level `TSTypeAliasDeclaration` / `TSInterfaceDeclaration`
  whose name **ends with `Type`** (the redundant-suffix anti-pattern).
- **Option:** `allow: string[]` — exact type names to exempt
  (`['error', { allow: ['MimeType', 'ContentType'] }]`). Declared in `meta.schema`.
  Default `[]` → strict.
- **Not reported:** names not ending in `Type`; names in the `allow` list;
  non-top-level declarations.
- **Message id:** `typeSuffix` — `"Type name '{{name}}' must not end with 'Type'; drop the redundant suffix (or add it to this rule's allow option if 'Type' is integral to the name)."`

### 2. `no-jsx-ternary` (→ `withReact`)

Source: `rules/react.md` "No Ternaries for JSX Rendering" — use a `renderX`
function with `if` guards, not a ternary, to conditionally render JSX.

- **Reports:** a `ConditionalExpression` whose consequent **or** alternate is a
  `JSXElement` or `JSXFragment` (covers `cond ? <A/> : <B/>` and
  `cond ? <A/> : null`).
- **Not reported:** ternaries whose branches are strings/primitives/other
  expressions (e.g. `label={isDirty ? 'a' : 'b'}`) — explicitly allowed by the
  rule doc.
- **Message id:** `jsxTernary` — `"Do not use a ternary to render JSX; use a renderX function with if guards instead."`
- Applies in the React `**/*.tsx` block.

### 3. `dts-in-typings` (→ `withTypescript`)

Source: `rules/typescript.md` §Global Type Declaration Files — ambient `.d.ts`
must live in `src/typings/`, not elsewhere.

- **Reports:** once per file (on `Program`) when `context.filename` ends in
  `.d.ts` **and** its path does not contain a `typings/` directory segment.
- **Not reported:** `.d.ts` files under any `typings/` directory.
- **Message id:** `dtsLocation` — `"Ambient .d.ts files must live in a typings/ directory (e.g. src/typings/), not here."`

### 4. `schema-one-per-file` (→ `withTypescript`)

Source: `rules/typescript.md` §Types — one Zod schema (plus its inferred type)
per `.schema.ts` file.

- **Active only** for files matching `**/*.schema.ts`.
- **Detection (name-based, matches the dabay6 `Schema`-suffix convention):** counts
  top-level exported `const` declarations whose identifier name **ends with
  `Schema`**. Reports the **2nd and subsequent** such declarations.
- **Allowed alongside:** the one inferred type (`export type X = z.infer<…>`) is
  a `TSTypeAliasDeclaration`, not a `Schema`-named const, so it is not counted.
- **Message id:** `extraSchema` — `"A .schema.ts file must declare exactly one schema; move this schema to its own .schema.ts file."`

### 5. `named-hook-return-type` (→ `withReact`)

Source: `rules/react.md` §Hook Return Types — a hook's return type must be a
named type in its own file, never inline.

- **Reports:** a function whose name starts with `use` followed by an uppercase
  letter (a React hook: `useX`) — a `FunctionDeclaration`, or an
  arrow/function expression assigned to such a `const` — whose **return-type
  annotation is an inline `TSTypeLiteral`** (`(): { url: string } => …`).
- **Not reported:** a named return type (`(): UseXResult =>`); a hook with no
  return annotation (inferred — out of scope; a different concern); non-hook
  functions.
- **Message id:** `inlineHookReturn` — `"A hook's return type must be a named type in its own .type.ts file, not an inline object literal."`
- Complements `no-inline-object-type` (which covers assertions / generic args,
  not function return-type annotations).

## Plugin + config wiring

- Add the five `src/rules/*.ts` modules; register them in the plugin's `rules`
  (the `index.ts` / `plugin.ts` barrel) under the `dabay6/` namespace.
- `withTypescript`: add `dabay6/no-type-suffix-in-name`, `dabay6/dts-in-typings`,
  `dabay6/schema-one-per-file` at `error` in the main block. **No test-block
  exemption needed for these** — unlike `no-inline-object-type` (which tests
  rely on for inline mock/JSON casts), none of the five conflict with normal
  test patterns, so they stay on in `__tests__/`. (Revisit only if a real
  fixture is found to need an exemption.)
- `withReact`: add `dabay6/no-jsx-ternary` and `dabay6/named-hook-return-type` at
  `error` (the React `**/*.tsx` block for the JSX rule; hook rule applies to the
  React file set).

## Testing

- A **RuleTester** suite per rule, covering valid + invalid cases including the
  exceptions: `no-type-suffix-in-name` (suffix flagged; `allow` option exempts;
  non-suffix valid); `no-jsx-ternary` (JSX-branch ternary invalid; string-branch
  ternary valid; `cond ? <A/> : null` invalid); `dts-in-typings` (`.d.ts`
  outside `typings/` invalid; under `typings/` valid); `schema-one-per-file`
  (2nd `Schema` const invalid; one schema + inferred type valid; non-`.schema.ts`
  ignored); `named-hook-return-type` (inline-literal return invalid; named return
  valid; non-hook ignored; no-annotation ignored).
- The package **dogfoods clean**: adding the five at `error` must not surface any
  violation in this repo's own `src/`/`__tests__/` (verified by design).
- Full gate green: `tsc --noEmit`, `biome check .`, `eslint .` (0/0), `vitest`.

## Out of scope

- New rules beyond these five.
- Rolling the new rules out to consumer repos (each repo fixes its own
  violations when it next bumps the package — part of the broader rollout).
- Any change to the existing three rules or the factory structure beyond adding
  the five rule registrations.
