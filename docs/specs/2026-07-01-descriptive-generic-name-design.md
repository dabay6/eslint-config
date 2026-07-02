# `descriptive-generic-name` rule — design

- **Date:** 2026-07-01
- **Repo:** `HSP-Direct-LLC/eslint-config`
- **Issue:** #6 — Add descriptive-generic-name rule (obviates id-length generics exemption)
- **Status:** approved (pre-implementation)
- **Version impact:** one new custom rule wired at `error` = `feat` → release-please bumps the minor.

## Problem

Single-letter type-parameter names (`T`, `K`, `V`) are the main reason consumers
must exempt uppercase single letters from `id-length`. A rule requiring
**descriptive generic names** improves readability and removes that need: once
generics are always ≥2 chars and PascalCase, they naturally pass `id-length`
(min 2), so no generics-aware `id-length` variant is needed (per issue #6's
recommendation — a single rule, not two).

## Decisions (from brainstorm)

- **Config surface:** `pattern` (regex, default `^T[A-Z][A-Za-z]+$` — T-prefixed
  PascalCase, ≥2 chars) plus `allow` (exact-name string list). No separate
  `minLength` knob — it is redundant once a pattern is enforced. Mirrors the
  shape of the existing `no-type-suffix-in-name` rule (`allow` option).
- **Severity / scope:** wired into `withTypescript` at `'error'`, applied
  **everywhere including test files** (NOT added to the `hsp/tests` off-block) —
  generics in tests should be descriptive too. Landing at `error` is potentially
  breaking for consumers with single-letter generics; they opt in by bumping the
  version and rename on adoption, consistent with the other custom rules.
- **Suggestions, not autofix:** `meta.type: 'suggestion'`. Each report carries a
  single opt-in suggestion that renames the parameter **and all its in-scope
  references**. Renaming only the declaration would break compilation, so the
  suggestion is offered **only when** scope resolution succeeds and every
  reference is found; otherwise the violation is report-only.

## Rule contract

- **File:** `src/rules/descriptive-generic-name.ts`, a `Rule.RuleModule`.
- **Node visited:** `TSTypeParameter` — reads `node.name.name`. This single
  visitor covers generics on functions, arrow functions, classes, interfaces,
  type aliases, and methods (all carry a `TSTypeParameterDeclaration` whose
  `params` are `TSTypeParameter` nodes).
- **Reports when:** the name is **not** in `allow` **and** does **not** match the
  compiled `pattern`.
- **Options** (`meta.schema`, `additionalProperties: false`):
  - `pattern?: string` — default `^T[A-Z][A-Za-z]+$`. Compiled to a `RegExp`
    once per rule run (in `create`, from `context.options[0]`).
  - `allow?: string[]` — exact type-parameter names to exempt (e.g. `['T']`).
    Default `[]` (strict).
- **Message** (`messageId: 'nonDescriptiveGeneric'`):
  `"Type parameter '{{name}}' must be a descriptive PascalCase name (conventionally T-prefixed, e.g. TData, TContext); rename it, or add it to this rule's allow option."`
- **`meta.type`:** `'suggestion'`.
- **`meta.hasSuggestions`:** `true`.
- **`meta.docs.description`:** "Type parameter names must be descriptive
  (T-prefixed PascalCase), not single letters."

## Suggestions

For a reported parameter the rule computes a suggested descriptive name:

- **Conventional map** for common single letters:
  `T→TData`, `K→TKey`, `V→TValue`, `E→TError`, `R→TResult`, `P→TProps`,
  `S→TState`.
- **Fallback** for any other non-conforming name: `T` + PascalCase(name),
  skipping the `T` prefix if the name already starts with `T` (e.g. `foo→TFoo`,
  `Foo→TFoo`).

Reference renaming:

- Resolve the parameter's scope via `context.sourceCode.getScope(node)` and find
  the matching `Variable` (by name) among the scope's declared variables.
- The suggestion's `fix` rewrites the declaration identifier range plus every
  `reference.identifier` range to the suggested name.
- **Guard:** if the variable is not found or has zero references resolvable, skip
  the suggestion entirely (report-only) — never emit a fix that renames the
  declaration without its uses.

## Wiring

- Register in `src/plugin.ts`: `'descriptive-generic-name': descriptiveGenericName`.
- Add to the `hsp/typescript` `rules` block in `src/typescript.ts`:
  `'hsp/descriptive-generic-name': 'error'`.
- Do **not** add it to the `hsp/tests` off-block.

## Tests

`__tests__/descriptive-generic-name.test.ts`, RuleTester (parser =
`@typescript-eslint/parser`), mirroring the sibling rule tests:

- **valid:** `function f<TData>() {}`, `type Box<TValue> = TValue[]`,
  custom `pattern`, and `allow: ['T']` exempting a bare `T`.
- **invalid:** `function f<T>() {}`, `class C<K> {}`, `type X<Foo> = Foo`
  (non-T-prefixed), each `errors: [{ messageId: 'nonDescriptiveGeneric' }]`.
- **suggestion output:** assert `output` of the applied suggestion for at least
  one case, verifying the declaration **and** a reference are both renamed
  (e.g. `function f<T>(x: T): T {}` → `function f<TData>(x: TData): TData {}`).

## Out of scope

- No generics-aware `id-length` replacement rule (issue #6's explicit
  recommendation).
- No autofix (suggestions only).

## Acceptance

- Rule flags single-letter / non-descriptive generics and passes conforming
  ones; `allow` and custom `pattern` work.
- Suggestion renames declaration + all in-scope references, and is withheld when
  references can't be resolved.
- Wired at `error` in `withTypescript`; full gate (RuleTester + config smoke +
  build + typecheck + lint) is green.
