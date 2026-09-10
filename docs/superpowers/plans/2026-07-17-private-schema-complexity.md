# Private-Schema Complexity Refactor Implementation Plan (#55)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lower the cyclomatic/cognitive complexity of the two heavy AST visitor handlers in `no-inferred-type-from-private-schema.ts` by extracting their guard chains into named module-scope predicate helpers — with zero behavior change.

**Architecture:** The `TSTypeAliasDeclaration` and `VariableDeclaration` visitors currently inline long chains of AST guard checks. Extract those chains into pure, module-scope predicate helpers (`const isX = (node): boolean => …`), matching the existing predicate style in `src/rules/jsdoc-classify.ts`. The visitors shrink to a thin sequence of intent-named guards; closure state and the other visitors are untouched.

**Tech Stack:** TypeScript, ESLint `Rule.RuleModule` visitor API, Vitest + ESLint `RuleTester`.

## Global Constraints

- Behavior must not change: what the rule reports, its `messageId`, `message`, `data`, and option schema stay identical. Enforced by the existing test file `__tests__/no-inferred-type-from-private-schema.test.ts` passing **unchanged** (do not edit it).
- The repo dogfoods `dabay6.configs.typescript` on `src/` (`eslint.config.js`). Relevant rules: `no-inline-object-type` flags inline object **type** literals in annotations INCLUDING function return-type positions — so helper return types must be named/primitive (here: `boolean`), never an inline `{ … }`. No `explicit-function-return-type` rule is enabled, but the codebase convention is explicit return annotations on helpers.
- Follow the established helper style in `src/rules/jsdoc-classify.ts`: `const isName = (arg: Type): boolean => { … }` arrow-const, module scope, above the `rule` object.
- Reuse existing AST-shape types (`TypeAliasNode`, `VarDeclNode`) via the same `as unknown as X` cast pattern already in the file. Do not add new AST-shape type files.
- Commit messages: Conventional Commits; every body line ≤100 chars; subject lowercase; cspell-clean (avoid British spellings). Commit type: `refactor`.
- Import paths use explicit `.ts` extensions.
- Do NOT stage/commit the pre-existing unrelated working-tree changes: `.github/copilot-instructions.md`, `.gitignore`, `.fallowrc.json`.
- Work on branch `chore/55-private-schema-complexity` (already created off `main`; spec already committed).

---

### Task 1: Extract predicate helpers in no-inferred-type-from-private-schema.ts

Refactoring shipped code guarded by an existing test — the test file is the failing/passing oracle, so no new tests are written. Atomic single-file change; a reviewer judges it whole.

**Files:**
- Modify: `src/rules/no-inferred-type-from-private-schema.ts`
- Test (unchanged, used as oracle): `__tests__/no-inferred-type-from-private-schema.test.ts`

**Interfaces:**
- Produces (module-scope, NOT exported — private helpers): `isExportedTypeAlias`, `isZodInferReference`, `isInlineExportedConst`, `isTopLevelConstDeclaration`. Signatures below.
- Consumes: existing `TypeAliasNode` (`./types/type-alias-node.type.ts`) and `VarDeclNode` (`./types/var-decl-node.type.ts`). No change to `plugin.ts`, `meta`, or closure state (`declaredConsts`, `specifierExports`, `pending`).

- [ ] **Step 1: Confirm the existing test passes BEFORE any change (baseline oracle)**

Run: `npx vitest run __tests__/no-inferred-type-from-private-schema.test.ts`
Expected: PASS. This baseline is what the refactor must preserve.

- [ ] **Step 2: Replace the file with the refactored version**

Overwrite `src/rules/no-inferred-type-from-private-schema.ts` with exactly this content. The `create` closure state, `ExportNamedDeclaration`, `Program:exit`, and `meta` are byte-for-byte unchanged from the original; only the two heavy handlers are thinned and four helpers are added above `rule`.

```ts
import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';
import type { TypeAliasNode } from './types/type-alias-node.type.ts';
import type { VarDeclNode } from './types/var-decl-node.type.ts';

/**
 * True when the alias is an inline `export type Foo = …` (parent is an
 * `ExportNamedDeclaration` directly under `Program`). A type alias exported later
 * via a specifier (`export { Foo }`) is intentionally NOT treated as exported —
 * under-reporting only; the dabay6 convention uses inline `export type`.
 */
const isExportedTypeAlias = (alias: TypeAliasNode): boolean =>
  alias.parent?.type === 'ExportNamedDeclaration' && alias.parent?.parent?.type === 'Program';

/**
 * True when a type-alias annotation is `z.infer<typeof X>` (also `z.output` /
 * `z.input`) — i.e. a `TSTypeReference` to the qualified name `z.infer|output|input`
 * whose single type argument is a `typeof` query (`TSTypeQuery`). Assumes the dabay6
 * convention `import { z } from 'zod'` (namespace `z`).
 */
const isZodInferReference = (annotation: TypeAliasNode['typeAnnotation']): boolean => {
  const typeName = annotation?.typeName;
  const method = typeName?.right?.name;
  const isZodInfer =
    typeName?.type === 'TSQualifiedName' &&
    typeName.left?.name === 'z' &&
    (method === 'infer' || method === 'output' || method === 'input');

  if (annotation?.type !== 'TSTypeReference' || !isZodInfer) {
    return false;
  }

  return annotation.typeArguments?.params?.[0]?.type === 'TSTypeQuery';
};

/**
 * True when a `const` declaration is an inline `export const …` (parent is an
 * `ExportNamedDeclaration` directly under `Program`).
 */
const isInlineExportedConst = (decl: VarDeclNode): boolean =>
  decl.parent?.type === 'ExportNamedDeclaration' && decl.parent?.parent?.type === 'Program';

/**
 * True when a declaration is a top-level `const` — declared directly under
 * `Program`, or inline-exported (`export const …`) at the top level.
 */
const isTopLevelConstDeclaration = (decl: VarDeclNode): boolean => {
  if (decl.kind !== 'const') {
    return false;
  }

  return decl.parent?.type === 'Program' || isInlineExportedConst(decl);
};

/**
 * In a `.schema.ts` file, an exported type alias of the form
 * `z.infer<typeof X>` (also `z.output` / `z.input`) is reported when `X` is a
 * locally-declared const that is NOT exported. Combined with `schema-one-per-file`,
 * this enforces: an exported inferred type must come from the file's single
 * exported schema. Private helper schemas stay fully private — schema and type.
 *
 * Assumes the dabay6 convention `import { z } from 'zod'` (namespace `z`). Type
 * aliases referencing an imported or non-local identifier are out of scope.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.schema.ts')) {
      return {};
    }

    // name -> declared-and-inline-exported? (true only when `export const`)
    const declaredConsts = new Map<string, boolean>();
    // names exported via a specifier (`export { X }`), regardless of order.
    const specifierExports = new Set<string>();
    // exported TSTypeAliasDeclaration nodes whose value looks like
    // `z.infer<typeof X>`; re-checked at Program:exit since declaration order
    // between the schema and the type alias is not guaranteed.
    const pending: Rule.Node[] = [];

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        // Inline `export const …` is handled by the VariableDeclaration visitor.
        if (exportDecl.declaration != null) {
          return;
        }

        for (const specifier of exportDecl.specifiers ?? []) {
          const name = specifier.local?.name;

          if (name != null) {
            specifierExports.add(name);
          }
        }
      },

      'Program:exit'() {
        for (const aliasNode of pending) {
          const alias = aliasNode as unknown as TypeAliasNode;
          const schema = alias.typeAnnotation?.typeArguments?.params?.[0]?.exprName?.name;
          const name = alias.id?.name;

          if (schema == null || name == null) {
            continue;
          }

          const exported = declaredConsts.get(schema) === true || specifierExports.has(schema);

          // Only local consts are in scope; imported/global identifiers are skipped.
          if (declaredConsts.has(schema) && !exported) {
            context.report({
              data: { name, schema },
              messageId: 'privateSchemaType',
              node: alias.id as unknown as Rule.Node,
            });
          }
        }
      },

      TSTypeAliasDeclaration(node: Rule.Node) {
        const alias = node as unknown as TypeAliasNode;

        if (!isExportedTypeAlias(alias)) {
          return;
        }

        if (!isZodInferReference(alias.typeAnnotation)) {
          return;
        }

        pending.push(node);
      },

      VariableDeclaration(node) {
        const decl = node as unknown as VarDeclNode;

        if (!isTopLevelConstDeclaration(decl)) {
          return;
        }

        const inlineExport = isInlineExportedConst(decl);

        for (const declarator of decl.declarations ?? []) {
          const name = declarator.id?.name;

          if (name != null) {
            declaredConsts.set(name, inlineExport);
          }
        }
      },
    };
  },
  meta: {
    docs: { description: 'An exported inferred type must come from an exported schema' },
    messages: {
      privateSchemaType:
        'Exported type `{{name}}` is inferred from schema `{{schema}}`, which is not exported. Export the ' +
        'schema (moving it to its own `.schema.ts` file) or drop the type export.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 3: Run the oracle test — must pass UNCHANGED**

Run: `npx vitest run __tests__/no-inferred-type-from-private-schema.test.ts`
Expected: PASS, with the test file unedited. This is the behavior-preservation proof. (The original handlers and the new helper-based handlers are logically equivalent: `isExportedTypeAlias` = the old `exportedAlias` guard; `isZodInferReference` folds the old `isZodInfer` boolean + the `TSTypeReference` guard + the `TSTypeQuery` arg check; `isTopLevelConstDeclaration` = the old `kind === 'const'` + `topLevel` guard; `isInlineExportedConst` = the old `inlineExport` expression.)

- [ ] **Step 4: Typecheck**

Run: `npm run typecheck`
Expected: PASS, no errors. Confirms the helper signatures and the `TypeAliasNode['typeAnnotation']` indexed-access param type resolve.

- [ ] **Step 5: Build**

Run: `npm run build`
Expected: tsup completes; `dist/` regenerated (required before self-lint, which consumes `./dist/index.js`).

- [ ] **Step 6: Self-lint — the dogfood gate**

Run: `npm run lint`
Expected: `biome check` and `eslint .` both clean. Confirms the helpers trip no rule — in particular that no helper return type is an inline object literal (`no-inline-object-type`), which is why all four return `boolean`.

- [ ] **Step 7: Full test suite**

Run: `npm test`
Expected: 354/354 passing, output pristine.

- [ ] **Step 8: (Optional) confirm complexity dropped**

If the `fallow` MCP tools are available, run `check_health` or `audit` on `src/rules/no-inferred-type-from-private-schema.ts` and confirm the `TSTypeAliasDeclaration` / `VariableDeclaration` handlers' cyclomatic/cognitive scores dropped versus the #53 baseline (cyclo 19/11). This is advisory evidence, not a gate.

- [ ] **Step 9: Commit**

```bash
git add src/rules/no-inferred-type-from-private-schema.ts docs/superpowers/plans/2026-07-17-private-schema-complexity.md
git commit -m "refactor: extract private-schema rule predicate helpers (#55)"
```

Body (wrap ≤100 chars):

```
Extract the z.infer<typeof X> detection and the top-level-const checks in
no-inferred-type-from-private-schema into named module-scope predicate
helpers, thinning the two heavy AST handlers. Behavior is unchanged; the
existing rule test passes unchanged.
```

---

## Self-Review

**Spec coverage:**
- Extract `z.infer` detection into named predicate → `isZodInferReference` (Step 2). ✓
- Extract exported-type-alias guard → `isExportedTypeAlias`. ✓
- Extract top-level-const classification → `isTopLevelConstDeclaration` + `isInlineExportedConst`. ✓
- Handlers thinned; `Program:exit`/`ExportNamedDeclaration`/closure state/`meta` unchanged. ✓
- No behavior change, existing test unchanged → Steps 1, 3, 7. ✓
- Reuse existing AST types, no new type file → Interfaces block; helpers use `TypeAliasNode`/`VarDeclNode`. ✓
- Deviation from spec sketch: spec floated a `{ topLevel, inlineExport }` object return for `isTopLevelConst`; replaced with two boolean predicates to satisfy `no-inline-object-type` and match the `jsdoc-classify.ts` convention. Behavior identical. ✓

**Placeholder scan:** No TBD/TODO; Step 2 shows the complete file. ✓

**Type consistency:** Helper names (`isExportedTypeAlias`, `isZodInferReference`, `isInlineExportedConst`, `isTopLevelConstDeclaration`) are used identically in the Interfaces block, the helper definitions, and the call sites in the two handlers. All return `boolean`. ✓
