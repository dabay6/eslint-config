# Zod Schema Rules + eslint-plugin-zod Adoption — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two always-on custom ESLint rules for Zod schema file organization, and adopt `eslint-plugin-zod` through a new opt-in `withZod()` factory with a version-gated rule set.

**Architecture:** Custom rules follow the existing `src/rules/*.ts` pattern (a `Rule.RuleModule` default export, registered in `src/plugin.ts`, wired at `'error'` in `src/typescript.ts`). The external plugin is wrapped in a `src/zod.ts` factory mirroring `src/tailwind.ts`, exported from `src/index.ts` as both a named factory (`withZod`) and a preset getter (`configs.zod`). AST-node shapes for rules live in `src/rules/types/*.type.ts` because the repo lints its own source with `no-inline-object-type` / `no-type-outside-type-file`.

**Tech Stack:** TypeScript (ESM, `.ts` extensions in imports), ESLint 10 flat config, `typescript-eslint` 8.62, `eslint-plugin-zod`, vitest 4 + ESLint `RuleTester`, biome + eslint self-lint, tsup build.

## Global Constraints

- **ESLint 10 only:** `peerDependencies.eslint` is `">=10 <11"`. Any new dependency must work under ESLint 10.6.
- **Node ESM with explicit extensions:** all intra-repo imports use `.ts` suffixes (e.g. `import x from './foo.ts'`). Test imports use the `@/` alias mapping to `src/` (e.g. `@/rules/foo.ts`).
- **Self-lint compliance:** rule/factory source is linted by the repo's own `withTypescript` config. Do NOT put multi-field object types inline in `.ts` rule files — define them as `src/rules/types/<name>.type.ts` (one exported type per file). Nested inline object literals *inside a `.type.ts` alias* are allowed (see `export-decl.type.ts`).
- **Schema naming convention:** dabay6 Zod schemas use the `…Schema` suffix (PascalCase, e.g. `TaskMetaSchema`). Existing rules key off this suffix.
- **Custom rule severity:** always-on custom rules are `'error'` in the `dabay6/typescript` block. Placement/leak rules follow the precedent: folder rules are NOT disabled in the tests block; `.schema.ts`-content rules (like `no-schema-outside-schema-file`) ARE disabled in the tests block.
- **Commits:** Conventional Commits. New rules/factory are `feat:` (minor via release-please). Note the schema-migration impact in the commit body as an "action required" line; do NOT mark BREAKING (minor, per approved spec).
- **`withZod()` version default:** `4`.

---

### Task 1: Custom rule `schema-file-in-schemas-folder`

A `.schema.ts` file must live under a `schemas/` directory at any depth. Near-exact mirror of `type-file-in-types-folder`.

**Files:**
- Create: `src/rules/schema-file-in-schemas-folder.ts`
- Create: `__tests__/schema-file-in-schemas-folder.test.ts`
- Modify: `src/plugin.ts` (import + register)
- Modify: `src/typescript.ts` (wire at `'error'` in the `dabay6/typescript` rules block)
- Modify: `__tests__/index.test.ts` (add rule key to the exact-list assertion)
- Modify: `__tests__/typescript-preset.test.ts` (assert severity for a source `.ts` file)

**Interfaces:**
- Produces: default export `rule: Rule.RuleModule`; registered plugin key `dabay6/schema-file-in-schemas-folder`; messageId `notInSchemasFolder`.

- [ ] **Step 1: Write the failing test**

Create `__tests__/schema-file-in-schemas-folder.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/schema-file-in-schemas-folder.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('schema-file-in-schemas-folder', rule, {
  invalid: [
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'notInSchemasFolder' }],
      filename: 'src/core/foo.schema.ts',
    },
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'notInSchemasFolder' }],
      filename: 'foo.schema.ts',
    },
  ],
  valid: [
    // Directly under schemas/
    { code: 'export const FooSchema = z.object({});', filename: 'src/schemas/foo.schema.ts' },
    // Nested grouping under schemas/
    { code: 'export const FooSchema = z.object({});', filename: 'src/schemas/task/foo.schema.ts' },
    { code: 'export const FooSchema = z.object({});', filename: 'src/core/schemas/foo.schema.ts' },
    // Not a .schema.ts file — rule does not apply.
    { code: 'export const FooSchema = z.object({});', filename: 'src/schemas.ts' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/schema-file-in-schemas-folder.test.ts`
Expected: FAIL — cannot resolve `@/rules/schema-file-in-schemas-folder.ts` (module not found).

- [ ] **Step 3: Write the rule**

Create `src/rules/schema-file-in-schemas-folder.ts`:

```ts
import type { Rule } from 'eslint';
import path from 'node:path';

/**
 * A `*.schema.ts` file must live under a `schemas/` directory at any depth, so
 * grouping subfolders (e.g. `schemas/task/`, `core/schemas/`) are allowed.
 * `no-schema-outside-schema-file` enforces the `.schema.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.schema.ts')) {
      return {};
    }

    // Anchor below the project root so a `schemas` directory ABOVE the checkout
    // cannot spuriously satisfy the rule.
    const relative = path.relative(context.cwd, filename);
    const segments = relative.split(/[/\\]/).slice(0, -1);
    const inSchemasFolder = segments.includes('schemas');

    return {
      Program(node) {
        if (!inSchemasFolder) {
          context.report({ messageId: 'notInSchemasFolder', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'A .schema.ts file must live under a schemas/ folder' },
    messages: {
      notInSchemasFolder:
        'A `.schema.ts` file must live under a `schemas/` folder (any depth); move it into a `schemas/` directory.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/schema-file-in-schemas-folder.test.ts`
Expected: PASS (all invalid + valid cases).

- [ ] **Step 5: Register the rule in the plugin**

In `src/plugin.ts`, add the import (alphabetical, after `noSchemaOutsideSchemaFile`):

```ts
import schemaFileInSchemasFolder from './rules/schema-file-in-schemas-folder.ts';
```

And add to the `rules` object (alphabetical, before `schema-one-per-file`):

```ts
    'schema-file-in-schemas-folder': schemaFileInSchemasFolder,
```

- [ ] **Step 6: Wire the rule at `error` in the TypeScript config**

In `src/typescript.ts`, in the `dabay6/typescript` block's `rules` (the `// dabay6 custom rules` group), add (alphabetical, after `'dabay6/no-type-suffix-in-name': 'error',`):

```ts
        'dabay6/schema-file-in-schemas-folder': 'error',
```

Do NOT add it to the `dabay6/tests` block (folder rules stay on in tests, mirroring `type-file-in-types-folder`).

- [ ] **Step 7: Update the plugin rule-list test**

In `__tests__/index.test.ts`, add `'schema-file-in-schemas-folder',` to the array in the `default export exposes all rules` test (the list is `.sort()`ed, so position within the literal does not matter — but keep it readable, e.g. before `'schema-one-per-file'`).

- [ ] **Step 8: Add a preset severity assertion**

In `__tests__/typescript-preset.test.ts`, in the first test (`resolves the … dabay6-convention rules …`), add after the `type-file-in-types-folder` assertion:

```ts
    expect(r['dabay6/schema-file-in-schemas-folder']).toEqual([2]);
```

- [ ] **Step 9: Run the full test suite + self-lint**

Run: `npm run typecheck && npm test && npm run lint`
Expected: all green. (`npm run lint` runs `biome check . && eslint .` — confirms the new rule source passes the repo's own custom rules.)

- [ ] **Step 10: Commit**

```bash
git add src/rules/schema-file-in-schemas-folder.ts __tests__/schema-file-in-schemas-folder.test.ts src/plugin.ts src/typescript.ts __tests__/index.test.ts __tests__/typescript-preset.test.ts
git commit -m "feat: require .schema.ts files to live under a schemas/ folder" -m "New always-on dabay6/schema-file-in-schemas-folder rule mirrors type-file-in-types-folder. Action required: move existing .schema.ts files into a schemas/ directory."
```

---

### Task 2: Custom rule `no-inferred-type-from-private-schema`

In a `.schema.ts` file, an **exported** type alias defined as `z.infer<typeof X>` (or `z.output`/`z.input`) is reported when `X` is a **locally-declared but non-exported** const. Enforces: an exported inferred type must come from an exported schema.

**Files:**
- Create: `src/rules/types/type-alias-node.type.ts`
- Create: `src/rules/types/var-decl-node.type.ts`
- Create: `src/rules/no-inferred-type-from-private-schema.ts`
- Create: `__tests__/no-inferred-type-from-private-schema.test.ts`
- Modify: `src/plugin.ts` (import + register)
- Modify: `src/typescript.ts` (wire at `'error'`; add to `dabay6/tests` off-list)
- Modify: `__tests__/index.test.ts` (add rule key)
- Modify: `__tests__/typescript-preset.test.ts` (assert error for source, off for test file)

**Interfaces:**
- Consumes: `VarDeclarator` from `src/rules/types/var-declarator.type.ts` (existing: `{ id?: { name?: string }; type?: string }`).
- Produces: default export `rule: Rule.RuleModule`; plugin key `dabay6/no-inferred-type-from-private-schema`; messageId `privateSchemaType` (data: `name`, `schema`).
- Produces types: `TypeAliasNode`, `VarDeclNode`.

- [ ] **Step 1: Write the AST-shape type files**

Create `src/rules/types/type-alias-node.type.ts`:

```ts
/** Minimal shape of a `TSTypeAliasDeclaration` whose value may be `z.infer<typeof X>` at rule runtime. */
export type TypeAliasNode = {
  id?: { name?: string };
  parent?: { parent?: { type?: string }; type?: string };
  typeAnnotation?: {
    type?: string;
    typeArguments?: { params?: { exprName?: { name?: string }; type?: string }[] };
    typeName?: { left?: { name?: string }; right?: { name?: string }; type?: string };
  };
};
```

Create `src/rules/types/var-decl-node.type.ts`:

```ts
import type { VarDeclarator } from './var-declarator.type.ts';

/** Minimal shape of a top-level `VariableDeclaration` at rule runtime. */
export type VarDeclNode = {
  declarations?: VarDeclarator[];
  kind?: string;
  parent?: { parent?: { type?: string }; type?: string };
};
```

- [ ] **Step 2: Write the failing test**

Create `__tests__/no-inferred-type-from-private-schema.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-inferred-type-from-private-schema.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-inferred-type-from-private-schema', rule, {
  invalid: [
    // Private schema, exported inferred type.
    {
      code: 'const FooSchema = z.object({});\nexport type Foo = z.infer<typeof FooSchema>;',
      errors: [{ messageId: 'privateSchemaType' }],
      filename: 'foo.schema.ts',
    },
    // z.output variant.
    {
      code: 'const FooSchema = z.object({});\nexport type Foo = z.output<typeof FooSchema>;',
      errors: [{ messageId: 'privateSchemaType' }],
      filename: 'foo.schema.ts',
    },
    // Two leaks → two reports.
    {
      code: 'const ASchema = z.object({});\nconst BSchema = z.object({});\nexport type A = z.infer<typeof ASchema>;\nexport type B = z.infer<typeof BSchema>;',
      errors: [{ messageId: 'privateSchemaType' }, { messageId: 'privateSchemaType' }],
      filename: 'foo.schema.ts',
    },
  ],
  valid: [
    // Schema exported inline — its inferred type may be exported.
    {
      code: 'export const FooSchema = z.object({});\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.schema.ts',
    },
    // Schema exported via specifier (declaration order: export after decl).
    {
      code: 'const FooSchema = z.object({});\nexport { FooSchema };\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.schema.ts',
    },
    // Private schema whose inferred type is also private — fully internal, fine.
    {
      code: 'const HelperSchema = z.object({});\ntype Helper = z.infer<typeof HelperSchema>;',
      filename: 'foo.schema.ts',
    },
    // Inferred from an imported schema (not a local const) — out of scope.
    {
      code: "import { ImportedSchema } from './x.ts';\nexport type Foo = z.infer<typeof ImportedSchema>;",
      filename: 'foo.schema.ts',
    },
    // Not a .schema.ts file — rule does not apply.
    {
      code: 'const FooSchema = z.object({});\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.ts',
    },
  ],
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run __tests__/no-inferred-type-from-private-schema.test.ts`
Expected: FAIL — cannot resolve `@/rules/no-inferred-type-from-private-schema.ts`.

- [ ] **Step 4: Write the rule**

Create `src/rules/no-inferred-type-from-private-schema.ts`:

```ts
import type { Rule } from 'eslint';

import type { TypeAliasNode } from './types/type-alias-node.type.ts';
import type { VarDeclNode } from './types/var-decl-node.type.ts';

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
    // exported type aliases referencing `typeof <schema>` via z.infer/output/input.
    const pending: { name: string; node: Rule.Node; schema: string }[] = [];

    const isZodInfer = (typeName?: { left?: { name?: string }; right?: { name?: string }; type?: string }): boolean => {
      const method = typeName?.right?.name;

      return (
        typeName?.type === 'TSQualifiedName' &&
        typeName.left?.name === 'z' &&
        (method === 'infer' || method === 'output' || method === 'input')
      );
    };

    return {
      ExportNamedDeclaration(node) {
        const exp = node as unknown as { declaration?: unknown; specifiers?: { local?: { name?: string } }[] };

        // Inline `export const …` is handled by the VariableDeclaration visitor.
        if (exp.declaration != null) {
          return;
        }

        for (const specifier of exp.specifiers ?? []) {
          const name = specifier.local?.name;

          if (name != null) {
            specifierExports.add(name);
          }
        }
      },

      'Program:exit'() {
        for (const entry of pending) {
          const exported = declaredConsts.get(entry.schema) === true || specifierExports.has(entry.schema);

          // Only local consts are in scope; imported/global identifiers are skipped.
          if (declaredConsts.has(entry.schema) && !exported) {
            context.report({ data: { name: entry.name, schema: entry.schema }, messageId: 'privateSchemaType', node: entry.node });
          }
        }
      },

      TSTypeAliasDeclaration(node) {
        const alias = node as unknown as TypeAliasNode;
        const parent = alias.parent;
        const exportedAlias = parent?.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program';

        if (!exportedAlias) {
          return;
        }

        const annotation = alias.typeAnnotation;

        if (annotation?.type !== 'TSTypeReference' || !isZodInfer(annotation.typeName)) {
          return;
        }

        const arg = annotation.typeArguments?.params?.[0];

        if (arg?.type !== 'TSTypeQuery') {
          return;
        }

        const schema = arg.exprName?.name;
        const name = alias.id?.name;

        if (schema != null && name != null) {
          pending.push({ name, node: alias.id as unknown as Rule.Node, schema });
        }
      },

      VariableDeclaration(node) {
        const decl = node as unknown as VarDeclNode;

        if (decl.kind !== 'const') {
          return;
        }

        const parentType = decl.parent?.type;
        const inlineExport = parentType === 'ExportNamedDeclaration' && decl.parent?.parent?.type === 'Program';
        const topLevel = parentType === 'Program' || inlineExport;

        if (!topLevel) {
          return;
        }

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
        'Exported type `{{name}}` is inferred from schema `{{schema}}`, which is not exported. Export the schema (moving it to its own `.schema.ts` file) or drop the type export.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/no-inferred-type-from-private-schema.test.ts`
Expected: PASS (3 invalid, 5 valid).

- [ ] **Step 6: Register the rule in the plugin**

In `src/plugin.ts`, add the import (alphabetical, after `noChildrenProp` / before `noInlineObjectType` — place to keep alphabetical: after `noChildrenProp`):

```ts
import noInferredTypeFromPrivateSchema from './rules/no-inferred-type-from-private-schema.ts';
```

Add to the `rules` object (alphabetical, before `'no-inline-object-type'`):

```ts
    'no-inferred-type-from-private-schema': noInferredTypeFromPrivateSchema,
```

- [ ] **Step 7: Wire at `error` and disable in tests**

In `src/typescript.ts`, add to the `// dabay6 custom rules` group (alphabetical, before `'dabay6/no-inline-object-type'`):

```ts
        'dabay6/no-inferred-type-from-private-schema': 'error',
```

In the `dabay6/tests` block, add alongside `'dabay6/no-schema-outside-schema-file': 'off',`:

```ts
        'dabay6/no-inferred-type-from-private-schema': 'off',
```

- [ ] **Step 8: Update the plugin rule-list test**

In `__tests__/index.test.ts`, add `'no-inferred-type-from-private-schema',` to the `default export exposes all rules` array.

- [ ] **Step 9: Add preset severity assertions**

In `__tests__/typescript-preset.test.ts`:
- First test (source `.ts`): add `expect(r['dabay6/no-inferred-type-from-private-schema']).toEqual([2]);`
- Second test (`*.test.ts` off-list): add `expect(r['dabay6/no-inferred-type-from-private-schema']).toEqual([0]);`

- [ ] **Step 10: Run the full suite + self-lint**

Run: `npm run typecheck && npm test && npm run lint`
Expected: all green.

- [ ] **Step 11: Commit**

```bash
git add src/rules/no-inferred-type-from-private-schema.ts src/rules/types/type-alias-node.type.ts src/rules/types/var-decl-node.type.ts __tests__/no-inferred-type-from-private-schema.test.ts src/plugin.ts src/typescript.ts __tests__/index.test.ts __tests__/typescript-preset.test.ts
git commit -m "feat: forbid exported inferred types from private schemas" -m "New always-on dabay6/no-inferred-type-from-private-schema rule: in a .schema.ts file, an exported z.infer<typeof X> type requires X to be exported. Action required: move private helper schemas whose types are exported into their own .schema.ts files."
```

---

### Task 3: `withZod()` factory — install plugin + correctness-core rules

Install `eslint-plugin-zod`, verify ESLint 10 compatibility, and build the `withZod()` factory with the version-agnostic correctness-core rule set. The v4 layer is added in Task 4.

**Files:**
- Modify: `package.json` (add `eslint-plugin-zod` dependency)
- Create (maybe): `src/typings/vendor.d.ts` addition — only if the plugin ships no NodeNext-resolvable types (see Step 2)
- Create: `src/types/with-zod-options.type.ts`
- Create: `src/zod.ts`
- Create: `__tests__/zod.test.ts`
- Modify: `src/index.ts` (export `withZod`, `WithZodOptions`, add `configs.zod` getter)
- Modify: `__tests__/index.test.ts` (assert `withZod` + `configs.zod` exposed)
- Modify: `README.md` (presets table + factory usage snippet)

**Interfaces:**
- Produces: `withZod(options?: WithZodOptions) => FlatConfig[]`; type `WithZodOptions = { version?: 3 | 4; overrides?: Record<string, unknown> }`; preset getter `configs.zod`.
- The `dabay6/zod` config block name is used to locate the block in tests.

- [ ] **Step 1: Install the plugin**

Run: `npm install --save-exact eslint-plugin-zod`
Then confirm it resolves under ESLint 10 without a peer conflict:
Run: `npm ls eslint-plugin-zod eslint`
Expected: `eslint-plugin-zod` present; no `UNMET PEER DEPENDENCY` / `ERESOLVE` error. **If installation fails with a peer conflict on ESLint 10, STOP — the withZod track is gated on this. Report the exact error; Tasks 1–2 are unaffected and already deliver value.**

- [ ] **Step 2: Verify types resolve (add a shim only if needed)**

Create a one-line probe to check the plugin's default export + `configs.recommended` are typed under NodeNext:
Run: `node -e "import('eslint-plugin-zod').then(m => console.log(Object.keys(m.default ?? m)))"`
Expected: prints keys including `configs` and `rules`.

Then check TypeScript can see types: add `import zodPlugin from 'eslint-plugin-zod';` temporarily to `src/zod.ts` (Step 4) and run `npm run typecheck`. If typecheck errors with `Could not find a declaration file for module 'eslint-plugin-zod'`, append an ambient module to `src/typings/vendor.d.ts` mirroring the existing tailwind block:

```ts
// eslint-plugin-zod: ambient declaration if the package's types are not NodeNext-resolvable.
declare module 'eslint-plugin-zod' {
  import type { FlatConfig, RuleModule } from '@typescript-eslint/utils/ts-eslint';

  type RuleOptions = Record<string, unknown>;
  const plugin: {
    configs: {
      readonly recommended: FlatConfig.Config | FlatConfig.ConfigArray;
    };
    meta: { name: string; version: string };
    rules: Record<string, RuleModule<string, RuleOptions[]>>;
  };
  export = plugin;
}
```

(If the package ships proper types, skip this — do not add a redundant shim.)

- [ ] **Step 3: Write the options type**

Create `src/types/with-zod-options.type.ts`:

```ts
/** Options for {@link withZod}. */
export type WithZodOptions = {
  /** Extra rule overrides applied last (win over the curated set). */
  overrides?: Record<string, unknown>;
  /**
   * Zod major version. `4` (default) adds the v4 preference/deprecation rules on
   * top of the version-agnostic correctness core; `3` enables only the core.
   */
  version?: 3 | 4;
};
```

- [ ] **Step 4: Write the failing test (correctness core + var-name suffix)**

Create `__tests__/zod.test.ts`:

```ts
import { describe, expect, test } from 'vitest';

import { withZod } from '@/zod.ts';

const block = (cfg: ReturnType<typeof withZod>) => {
  return cfg.find((c) => { return c.name === 'dabay6/zod' }) as { rules?: Record<string, unknown> };
};

describe('withZod correctness core', () => {
  test('returns a flat-config array with the dabay6/zod block', () => {
    const cfg = withZod();

    expect(Array.isArray(cfg)).toBe(true);
    expect(block(cfg)).toBeTruthy();
  });

  test('enables version-agnostic correctness rules at error', () => {
    const rules = block(withZod())?.rules ?? {};

    expect(rules['zod/no-any-schema']).toBe('error');
    expect(rules['zod/no-unknown-schema']).toBe('error');
    expect(rules['zod/require-error-message']).toBe('error');
    expect(rules['zod/no-optional-and-default-together']).toBe('error');
    expect(rules['zod/no-throw-in-refine']).toBe('error');
    expect(rules['zod/consistent-schema-var-name']).toBe('error');
  });

  test('overrides win over the curated set', () => {
    const rules = block(withZod({ overrides: { 'zod/no-any-schema': 'off' } }))?.rules ?? {};

    expect(rules['zod/no-any-schema']).toBe('off');
  });
});
```

- [ ] **Step 5: Run test to verify it fails**

Run: `npx vitest run __tests__/zod.test.ts`
Expected: FAIL — cannot resolve `@/zod.ts`.

- [ ] **Step 6: Write the factory (core only for now)**

Create `src/zod.ts`:

```ts
import zodPlugin from 'eslint-plugin-zod';
import tseslint from 'typescript-eslint';

import type { WithZodOptions } from './types/with-zod-options.type.ts';

/**
 * Version-agnostic correctness / footgun rules. Safe for both Zod v3 and v4
 * because they do not depend on v4-only APIs. `consistent-schema-var-name`
 * defaults to the `Schema` suffix, matching the dabay6 naming convention and
 * closing the gap where an unsuffixed schema evades the file-placement rules.
 */
const CORRECTNESS_CORE: Record<string, string> = {
  'zod/consistent-schema-output-type-style': 'error',
  'zod/consistent-schema-var-name': 'error',
  'zod/no-any-schema': 'error',
  'zod/no-coerce-boolean': 'error',
  'zod/no-duplicate-schema-methods': 'error',
  'zod/no-empty-custom-schema': 'error',
  'zod/no-optional-and-default-together': 'error',
  'zod/no-throw-in-refine': 'error',
  'zod/no-unknown-schema': 'error',
  'zod/require-brand-type-parameter': 'error',
  'zod/require-error-message': 'error',
};

/**
 * ESLint config for projects using Zod. Opt-in (kept out of `withTypescript`):
 * spread after a base preset. Enables `eslint-plugin-zod`'s version-agnostic
 * correctness rules always; `version: 4` (default) additionally layers on the
 * v4 preference/deprecation rules.
 *
 * @param options - Zod major version (default 4) and extra rule overrides.
 * @returns A typescript-eslint flat-config array.
 */
export const withZod = ({ overrides }: WithZodOptions = {}) => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types incompatible with the pinned
  // @typescript-eslint/utils FlatConfig types. Runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    files: ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'],
    name: 'dabay6/zod',
    plugins: { zod: zodPlugin },
    rules: {
      ...CORRECTNESS_CORE,
      ...overrides,
    },
  });
};
```

> The `version` option is accepted but not yet consumed — Task 4 adds the v4 layer. Keeping the option in the type now avoids a breaking signature change between tasks.

- [ ] **Step 7: Run test to verify it passes**

Run: `npx vitest run __tests__/zod.test.ts`
Expected: PASS.

> If a rule name in `CORRECTNESS_CORE` is rejected by ESLint as unknown (rule not present in the installed plugin version), reconcile against the installed plugin: Run `node -e "import('eslint-plugin-zod').then(m => console.log(Object.keys((m.default ?? m).rules)))"` and correct the name. Update the test assertion to match.

- [ ] **Step 8: Wire into the index**

In `src/index.ts`:
- Add import: `import { withZod } from './zod.ts';`
- Add named exports (alphabetical among the `export { … }` lines): `export { withZod } from './zod.ts';` and `export type { WithZodOptions } from './types/with-zod-options.type.ts';`
- Add a `configs` getter (alphabetical, after `typescript`):

```ts
  /** Opt-in: adds eslint-plugin-zod correctness rules (+ v4 rules by default). Spread after a preset. */
  get zod() {
    return withZod();
  },
```

- [ ] **Step 9: Extend the index test**

In `__tests__/index.test.ts`, add a test:

```ts
  test('exposes withZod and configs.zod', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withZod).toBe('function');
    expect(dabay6.configs.zod.some((c) => { return c.rules?.['zod/no-any-schema'] === 'error' })).toBe(true);
  });
```

- [ ] **Step 10: Document in the README**

In `README.md`, add a row to the "Available presets" table:

```
| `dabay6.configs.zod` | Adds `eslint-plugin-zod` correctness rules; v4 preference/deprecation rules by default (`withZod({ version: 3 })` for Zod v3) |
```

And add a short usage section after the presets table:

````md
### Zod schema linting (opt-in)

```js
import dabay6, { withZod } from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.zod,            // Zod v4 (default)
  // ...withZod({ version: 3 }), // for a Zod v3 project
];
```
````

- [ ] **Step 11: Run the full suite + self-lint + build**

Run: `npm run typecheck && npm test && npm run lint && npm run build`
Expected: all green. `npm run build` confirms tsup bundles the new module and the `eslint-plugin-zod` import resolves in the dist output.

- [ ] **Step 12: Commit**

```bash
git add package.json package-lock.json src/zod.ts src/types/with-zod-options.type.ts __tests__/zod.test.ts src/index.ts __tests__/index.test.ts README.md
git add src/typings/vendor.d.ts 2>/dev/null || true
git commit -m "feat: add opt-in withZod() factory with eslint-plugin-zod correctness rules" -m "New dabay6.configs.zod preset / withZod() factory enabling the version-agnostic correctness rules from eslint-plugin-zod, including consistent-schema-var-name (Schema suffix)."
```

---

### Task 4: `withZod()` v4 rule layer

Add the v4-only preference/deprecation rules, gated behind `version: 4` (the default). `version: 3` keeps only the correctness core.

**Files:**
- Modify: `src/zod.ts` (add `V4_LAYER`, consume `version`)
- Modify: `__tests__/zod.test.ts` (assert v4 gating)

**Interfaces:**
- Consumes: `withZod` / `WithZodOptions` from Task 3.
- Produces: no new signatures; `withZod({ version: 4 })` (and default) now includes the v4 layer.

- [ ] **Step 1: Write the failing test**

Append to `__tests__/zod.test.ts`:

```ts
describe('withZod v4 gating', () => {
  test('default (v4) includes v4 preference rules', () => {
    const rules = block(withZod())?.rules ?? {};

    expect(rules['zod/prefer-meta']).toBe('error');
    expect(rules['zod/no-native-enum']).toBe('error');
  });

  test('version 3 excludes the v4 layer but keeps the core', () => {
    const rules = block(withZod({ version: 3 }))?.rules ?? {};

    expect(rules['zod/prefer-meta']).toBeUndefined();
    expect(rules['zod/no-native-enum']).toBeUndefined();
    expect(rules['zod/no-any-schema']).toBe('error');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/zod.test.ts`
Expected: FAIL — v4 rules undefined under default (layer not yet added).

- [ ] **Step 3: Add the v4 layer to the factory**

In `src/zod.ts`, add above `withZod`:

```ts
/**
 * v4-only preference / deprecation rules. Added only when `version: 4`; these
 * reference APIs that do not exist (or are not deprecated) in Zod v3.
 */
const V4_LAYER: Record<string, string> = {
  'zod/array-style': 'error',
  'zod/consistent-object-schema-type': 'error',
  'zod/no-native-enum': 'error',
  'zod/no-number-schema-with-finite': 'error',
  'zod/no-number-schema-with-int': 'error',
  'zod/no-number-schema-with-is-finite': 'error',
  'zod/no-number-schema-with-is-int': 'error',
  'zod/no-number-schema-with-safe': 'error',
  'zod/no-number-schema-with-step': 'error',
  'zod/no-promise-schema': 'error',
  'zod/no-schema-with-is-nullable': 'error',
  'zod/no-schema-with-is-optional': 'error',
  'zod/no-string-schema-with-uuid': 'error',
  'zod/no-transform-in-record-key': 'error',
  'zod/no-unnecessary-readonly': 'error',
  'zod/prefer-enum-over-literal-union': 'error',
  'zod/prefer-loose-object': 'error',
  'zod/prefer-meta': 'error',
  'zod/prefer-meta-last': 'error',
  'zod/prefer-strict-object': 'error',
  'zod/prefer-string-schema-with-trim': 'error',
  'zod/prefer-top-level-string-formats': 'error',
  'zod/prefer-trim-before-string-length-checks': 'error',
  'zod/prefer-tuple-over-array-length': 'error',
};
```

Change the `withZod` signature and `rules` assembly:

```ts
export const withZod = ({ overrides, version = 4 }: WithZodOptions = {}) => {
  const rules: Record<string, unknown> = {
    ...CORRECTNESS_CORE,
    ...(version === 4 ? V4_LAYER : {}),
    ...overrides,
  };

  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    files: ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'],
    name: 'dabay6/zod',
    plugins: { zod: zodPlugin },
    rules,
  });
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/zod.test.ts`
Expected: PASS (core + v4 gating).

> If any `V4_LAYER` rule name is unknown to the installed plugin, reconcile against `Object.keys((m.default ?? m).rules)` (see Task 3 Step 7) and correct it. If a rule marked here as v4 turns out to be genuinely version-agnostic per its docs, it may stay in the layer — the gate is about *correctness for v3*, so only demote a rule to the core if it is safe for v3.

- [ ] **Step 5: Sanity-check the v4 set against a real schema (validation gate)**

Point `withZod()` at a known v4 project to confirm the rules load and fire sensibly (no crashes, no absurd false positives):
Run (adjust path): `npx eslint --no-config-lookup --plugin zod -c /dev/stdin F:/dabay6direct/tools/tasks/packages/core/src/core/task/task-meta.schema.ts <<'EOF'` … or simpler, add a temporary fixture. Minimum bar: `npm test` green and the plugin emits no loader errors.
Expected: rules evaluate without runtime errors. (Findings themselves are the consumer's to fix.)

- [ ] **Step 6: Run the full suite + self-lint + build**

Run: `npm run typecheck && npm test && npm run lint && npm run build`
Expected: all green.

- [ ] **Step 7: Commit**

```bash
git add src/zod.ts __tests__/zod.test.ts
git commit -m "feat: layer Zod v4 preference/deprecation rules into withZod()" -m "withZod() default (version 4) adds the v4 rule layer; version 3 keeps only the correctness core."
```

---

## Self-Review

**Spec coverage:**
- Part 1 (schemas/ folder rule) → Task 1. ✓
- Part 2 (inferred-type leak, "exported type needs exported schema") → Task 2. ✓
- Part 3 (withZod factory, opt-in, version-gated, correctness core + v4 layer, consistent-schema-var-name suffix, skip import-source/error-property-style) → Tasks 3 & 4. Import-source and schema-error-property-style are omitted from both `CORRECTNESS_CORE` and `V4_LAYER` (the "skip" list). ✓
- Part 4 (ESLint 10 compat gate, var-name option confirmation, v3 core validation) → Task 3 Steps 1–2, 7; Task 4 Step 4 note. ✓ (`consistent-schema-var-name` default `after: 'Schema'` confirmed during brainstorm, so plain `'error'` enforces the suffix.)
- Part 5 (tests for both custom rules + factory smoke/gating; versioning as feat/minor with action-required note) → RuleTester tests in Tasks 1–2, factory tests in Tasks 3–4; commit bodies carry the action-required note. ✓
- Always-on placement of custom rules in `withTypescript` → Task 1 Step 6, Task 2 Step 7. ✓

**Placeholder scan:** No stubs or TBDs. Every code step contains complete, ready-to-save code. The Task 4 Step 5 command is a sanity gate with a clear minimum bar (`npm test` green + no loader errors) rather than a vague instruction. The "reconcile rule name" notes in Tasks 3–4 are concrete recovery actions (run a specific command, correct the name), not open-ended TODOs.

**Type consistency:** `WithZodOptions` (`version?: 3 | 4; overrides?`) is defined in Task 3 Step 3 and consumed unchanged in Task 4 Step 3. `withZod` returns `tseslint.config(...)` in both tasks. The `dabay6/zod` block name is used consistently in the factory and all tests. `TypeAliasNode` / `VarDeclNode` are defined in Task 2 Step 1 and imported in Step 4. Rule keys (`dabay6/schema-file-in-schemas-folder`, `dabay6/no-inferred-type-from-private-schema`) are identical across plugin registration, config wiring, and preset tests.
