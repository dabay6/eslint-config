# Design: Reduce complexity of no-inferred-type-from-private-schema handlers (#55)

## Problem

Fallow flagged (PR #53, advisory) high complexity in
`src/rules/no-inferred-type-from-private-schema.ts`:

- `TSTypeAliasDeclaration` handler — cyclomatic 19 / cognitive 7 / CRAP 97
- `VariableDeclaration` handler — cyclomatic 11 / cognitive 8 / CRAP 37

The scores are driven by long chains of AST-guard early returns
(`TSTypeReference` → `z.infer`/`output`/`input` → `typeArguments` → `TSTypeQuery` →
`exprName`). The rule is correct and fully unit-tested; CRAP is inflated by branch
count, not by untested paths.

## Approach

Extract the guard chains into module-scope named predicate helpers so each visitor
handler reads as a thin sequence of intent-named checks. Pure readability/complexity
refactor — no behavior change.

### Helpers (module scope, same file, above the rule)

- `isExportedTypeAlias(alias: TypeAliasNode): boolean` — the alias's parent is an
  `ExportNamedDeclaration` whose parent is `Program` (inline `export type Foo = …`).
- `isZodInferReference(annotation): boolean` — the annotation is a `TSTypeReference`
  whose `typeName` is a `TSQualifiedName` `z.infer` / `z.output` / `z.input`, **and**
  whose first type argument is a `TSTypeQuery`. Folds the current `isZodInfer` boolean,
  the `annotation?.type !== 'TSTypeReference'` guard, and the `TSTypeQuery` arg check
  into one predicate.
- `isTopLevelConst(decl: VarDeclNode): { inlineExport: boolean; topLevel: boolean }` —
  returns whether the declaration is `const`, top-level (parent `Program`) or inline
  `export const …` (parent `ExportNamedDeclaration` under `Program`), and the
  `inlineExport` flag the handler records into `declaredConsts`.

### Refactored handlers

- `TSTypeAliasDeclaration(node)` → cast to `TypeAliasNode`, `if (!isExportedTypeAlias(alias)) return`,
  `if (!isZodInferReference(alias.typeAnnotation)) return`, then `pending.push(node)`.
- `VariableDeclaration(node)` → cast, derive `{ topLevel, inlineExport }` via helper,
  `if (!topLevel) return`, then the existing loop recording declarator names.

The `Program:exit`, `ExportNamedDeclaration`, and closure state
(`declaredConsts`, `specifierExports`, `pending`) are unchanged.

## Non-goals

- No change to what the rule reports, its messageId, message, or option schema.
- Helpers are not exported (no new public surface); they exist only to lower per-handler
  complexity and improve readability. If a later change wants them unit-tested directly,
  exporting is a trivial follow-up — not in scope here.
- No re-typing of the AST shapes; helpers reuse the existing `TypeAliasNode` /
  `VarDeclNode` `.type.ts` types and the same `as unknown as X` cast pattern already in
  the file.

## Verification

- Existing `__tests__/no-inferred-type-from-private-schema.test.ts` passes
  **unchanged** — the behavior guarantee.
- `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` all green.
- Optional confirmation: Fallow `check_health` / `audit` on the changed file shows the
  two handlers' cyclomatic/cognitive scores dropped.
