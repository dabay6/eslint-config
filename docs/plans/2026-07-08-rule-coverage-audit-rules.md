# Rule-coverage audit rules (#30, #32, #33, #34) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close four rule-coverage-audit gaps (#30, #32, #33, #34) by adding five new custom ESLint rules, one stock rule config, and one classifier extension to `@dabay6/eslint-config`, shipped as v4.0.0.

**Architecture:** Each new custom rule is a `Rule.RuleModule` in `src/rules/`, registered in `src/plugin.ts`, and wired into a preset (`withTypescript` in `src/typescript.ts` or `withReact` in `src/react.ts`). File-class-scoped rules early-return on non-matching filenames. #30 extends the shared `src/rules/jsdoc-classify.ts` classifier and re-wires the two existing `require-jsdoc-*` rules. Every rule ships with a `RuleTester` unit test; presets get severity-assertion tests.

**Tech Stack:** ESLint 10 flat config, `typescript-eslint` 8.62, `@typescript-eslint/parser`, Vitest 4 `RuleTester`, tsup build, Biome + ESLint self-lint gate.

## Global Constraints

- **Version:** ships as **v4.0.0** (breaking). Commits that introduce a new error-level rule use `feat!:` with a `BREAKING CHANGE:` footer. Current version is 3.4.0.
- **Custom-rule convention:** rule module default-exports a `Rule.RuleModule`; `meta.type` is `'problem'` for correctness rules, `'suggestion'` for stylistic; `meta.schema` is `[]` (no options) unless stated; messages use `{{name}}` placeholders with `context.report({ data: { name }, … })`.
- **AST access convention:** cast nodes via `as unknown as <ShapeType>` using the shared minimal shape types in `src/rules/types/`; do not import `@typescript-eslint` AST types into rule modules.
- **File-class scoping:** a rule that applies only to `*.schema.ts` / `*.type.ts` / `*.hook.ts` / `*.props.ts` returns `{}` from `create()` when `context.filename` does not match.
- **Import style:** rule modules import shared types via the `@/rules/types/...` alias with an explicit `.ts` extension (e.g. `import type { NamedDecl } from '@/rules/types/named-decl.type.ts';`).
- **Test boilerplate:** every rule test file repeats the `RuleTester` setup block used by existing tests (assign `afterAll`/`describe`/`it`/`itOnly`, construct with `tsParser`).
- **Registration order:** entries in `src/plugin.ts` `rules` map and the rule lists in `src/typescript.ts` are kept alphabetically sorted (matches existing order and the `perfectionist` sort the repo enforces on itself).
- **Gate:** `npm run typecheck && npm run test && npm run build && npm run lint` must pass. `lint` is `biome check . && eslint .` (no `--max-warnings 0`; `warn`-level rules do not fail it). Self-lint uses the **built** `dist/`, so `build` must precede `lint`.

---

## File Structure

**New rule modules (`src/rules/`):**
- `no-schema-outside-schema-file.ts` — #34.1
- `type-file-in-types-folder.ts` — #34.2
- `hook-naming.ts` — #34.3
- `props-name-suffix.ts` — #34.4
- `no-children-prop.ts` — #33

**New test files (`__tests__/`):** one per new rule, same basename + `.test.ts`.

**Modified:**
- `src/plugin.ts` — register the five new rules.
- `src/typescript.ts` — wire #34.1, #34.2, #34.3, #32; add #34.1 to the tests-off block.
- `src/react.ts` — wire #33, #34.4; add #34.4 to a tests-off block.
- `src/rules/jsdoc-classify.ts` — add `isDocumentableDeclaration` + `isSchemaConst`, extend `isPublic`.
- `src/rules/require-jsdoc-public.ts` / `require-jsdoc-internal.ts` — subscribe new node types, route by tier.
- `__tests__/typescript-preset.test.ts` / `__tests__/react.test.ts` — assert new wiring.
- `__tests__/require-jsdoc-public.test.ts` / `require-jsdoc-internal.test.ts` — new declaration-kind cases.
- `README.md` + `docs/migrations/` — document the changes.

---

## Task 1: `dabay6/no-children-prop` (#33)

**Files:**
- Create: `src/rules/no-children-prop.ts`
- Create: `__tests__/no-children-prop.test.ts`
- Modify: `src/plugin.ts`
- Modify: `src/react.ts` (the `dabay6/react` `**/*.tsx` block)
- Modify: `__tests__/react.test.ts`

**Interfaces:**
- Produces: rule id `dabay6/no-children-prop`, message id `noChildrenProp`. Wired at `'error'` in `withReact`'s `dabay6/react` block.

- [ ] **Step 1: Write the failing test**

Create `__tests__/no-children-prop.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-children-prop.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true }, ecmaVersion: 'latest', sourceType: 'module' },
  },
});

ruleTester.run('no-children-prop', rule, {
  invalid: [
    { code: 'const x = <Foo children={bar} />;', errors: [{ messageId: 'noChildrenProp' }], filename: 'x.tsx' },
    { code: 'const x = <Foo children="hi" />;', errors: [{ messageId: 'noChildrenProp' }], filename: 'x.tsx' },
  ],
  valid: [
    { code: 'const x = <Foo>bar</Foo>;', filename: 'x.tsx' },
    { code: 'const x = <Foo bar={1} />;', filename: 'x.tsx' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/no-children-prop.test.ts`
Expected: FAIL — cannot resolve `@/rules/no-children-prop.ts`.

- [ ] **Step 3: Write the rule**

Create `src/rules/no-children-prop.ts`:

```ts
import type { Rule } from 'eslint';

/** Minimal shape of a JSXAttribute node's name at rule runtime. */
type JsxAttributeNode = { name?: { name?: string } };

/**
 * Do not pass `children` as a JSX prop (rules/react.md — nest children between
 * the tags instead). Fires on a `JSXAttribute` whose name is `children`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return {
      JSXAttribute(node) {
        const attr = node as unknown as JsxAttributeNode;

        if (attr.name?.name === 'children') {
          context.report({ messageId: 'noChildrenProp', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'Do not pass children as a JSX prop' },
    messages: {
      noChildrenProp: 'Do not pass `children` as a JSX prop; nest children between the tags instead.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in the plugin**

In `src/plugin.ts`, add the import (alphabetical) and map entry:

```ts
import noChildrenProp from './rules/no-children-prop.ts';
```
```ts
    'no-children-prop': noChildrenProp,
```
(Place `'no-children-prop'` before `'no-inline-object-type'` in the `rules` map.)

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/no-children-prop.test.ts`
Expected: PASS (4 cases).

- [ ] **Step 6: Wire into `withReact`**

In `src/react.ts`, in the `dabay6/react` block's `rules` (the `**/*.tsx` block), add:

```ts
        'dabay6/no-children-prop': 'error',
```
(Add above the existing `'react-refresh/only-export-components'` line.)

- [ ] **Step 7: Add the preset-wiring assertion**

In `__tests__/react.test.ts`, add a test inside the `describe('withReact', …)` block:

```ts
  test('wires no-children-prop at error in the tsx block', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['dabay6/no-children-prop'] === 'error' });

    expect(block).toBeTruthy();
  });
```

- [ ] **Step 8: Run the affected tests**

Run: `npx vitest run __tests__/no-children-prop.test.ts __tests__/react.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/rules/no-children-prop.ts __tests__/no-children-prop.test.ts src/plugin.ts src/react.ts __tests__/react.test.ts
git commit -m "$(printf 'feat!: add dabay6/no-children-prop rule (React) (#33)\n\nFlags a JSXAttribute named children; nest children instead. Custom\nrule (no eslint-plugin-react dependency). Wired at error in withReact.\n\nBREAKING CHANGE: new error-level rule surfaces violations in consumers.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 2: `dabay6/no-schema-outside-schema-file` (#34.1)

**Files:**
- Create: `src/rules/no-schema-outside-schema-file.ts`
- Create: `__tests__/no-schema-outside-schema-file.test.ts`
- Modify: `src/plugin.ts`
- Modify: `src/typescript.ts` (main rules block + tests-off block)
- Modify: `__tests__/typescript-preset.test.ts`

**Interfaces:**
- Consumes: `ExportDecl` from `@/rules/types/export-decl.type.ts` (`{ declaration?: { declarations?: VarDeclarator[]; type?: string }; parent?: { type?: string } }`).
- Produces: rule id `dabay6/no-schema-outside-schema-file`, message id `misplacedSchema`. `error` in `withTypescript`, `off` in the `dabay6/tests` block.

- [ ] **Step 1: Write the failing test**

Create `__tests__/no-schema-outside-schema-file.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-schema-outside-schema-file.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-schema-outside-schema-file', rule, {
  invalid: [
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'misplacedSchema' }],
      filename: 'foo.ts',
    },
    {
      code: 'export const FooSchema = z.object({}), BarSchema = z.object({});',
      errors: [{ messageId: 'misplacedSchema' }, { messageId: 'misplacedSchema' }],
      filename: 'foo.ts',
    },
  ],
  valid: [
    // Right home: a .schema.ts file.
    { code: 'export const FooSchema = z.object({});', filename: 'foo.schema.ts' },
    // Non-schema const anywhere is fine.
    { code: 'export const foo = 1;', filename: 'foo.ts' },
    // Non-exported schema const is out of scope (matches schema-one-per-file).
    { code: 'const FooSchema = z.object({});', filename: 'foo.ts' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/no-schema-outside-schema-file.test.ts`
Expected: FAIL — cannot resolve the rule module.

- [ ] **Step 3: Write the rule**

Create `src/rules/no-schema-outside-schema-file.ts`:

```ts
import type { Rule } from 'eslint';

import type { ExportDecl } from '@/rules/types/export-decl.type.ts';

/**
 * A Zod schema const (matched by the `Schema` naming suffix) must live in its
 * own `*.schema.ts` file (rules/typescript.md §Types). The inverse of
 * `schema-one-per-file`: in any non-`.schema.ts` file, a top-level exported
 * `…Schema` const is reported. Non-exported consts are out of scope, matching
 * how `schema-one-per-file` counts only exported schemas.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (context.filename.endsWith('.schema.ts')) {
      return {};
    }

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        if (exportDecl.parent?.type !== 'Program' || exportDecl.declaration?.type !== 'VariableDeclaration') {
          return;
        }
        for (const declarator of exportDecl.declaration.declarations ?? []) {
          const name = declarator.id?.name;

          if (typeof name === 'string' && name.endsWith('Schema')) {
            context.report({
              data: { name },
              messageId: 'misplacedSchema',
              node: declarator.id as unknown as Rule.Node,
            });
          }
        }
      },
    };
  },
  meta: {
    docs: { description: 'A Zod schema const must live in its own .schema.ts file' },
    messages: {
      misplacedSchema: 'Schema `{{name}}` must live in its own `.schema.ts` file; move it there.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in the plugin**

In `src/plugin.ts` add (alphabetical — after `named-hook-return-type`, before `no-children-prop`):

```ts
import noSchemaOutsideSchemaFile from './rules/no-schema-outside-schema-file.ts';
```
```ts
    'no-schema-outside-schema-file': noSchemaOutsideSchemaFile,
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/no-schema-outside-schema-file.test.ts`
Expected: PASS (5 cases).

- [ ] **Step 6: Wire into `withTypescript`**

In `src/typescript.ts`, in the `dabay6/typescript` block's `rules`, add (after `dabay6/no-relative-parent-import`):

```ts
        'dabay6/no-schema-outside-schema-file': 'error',
```

And in the `dabay6/tests` block's `rules`, add (alphabetically near the other `dabay6/` offs):

```ts
        'dabay6/no-schema-outside-schema-file': 'off',
```

- [ ] **Step 7: Add preset assertions**

In `__tests__/typescript-preset.test.ts`, in the first test (source `.ts`) add:

```ts
    expect(r['dabay6/no-schema-outside-schema-file']).toEqual([2]);
```

In the second test (`foo.test.ts`) add:

```ts
    expect(r['dabay6/no-schema-outside-schema-file']).toEqual([0]);
```

- [ ] **Step 8: Run the affected tests**

Run: `npx vitest run __tests__/no-schema-outside-schema-file.test.ts __tests__/typescript-preset.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/rules/no-schema-outside-schema-file.ts __tests__/no-schema-outside-schema-file.test.ts src/plugin.ts src/typescript.ts __tests__/typescript-preset.test.ts
git commit -m "$(printf 'feat!: add dabay6/no-schema-outside-schema-file rule (#34)\n\nFlags a top-level exported ...Schema const in any non-.schema.ts file\n(the inverse of schema-one-per-file). error in withTypescript, off in\ntest files.\n\nBREAKING CHANGE: new error-level rule surfaces violations in consumers.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 3: `dabay6/type-file-in-types-folder` (#34.2)

**Files:**
- Create: `src/rules/type-file-in-types-folder.ts`
- Create: `__tests__/type-file-in-types-folder.test.ts`
- Modify: `src/plugin.ts`
- Modify: `src/typescript.ts` (main rules block only — stays on in tests)
- Modify: `__tests__/typescript-preset.test.ts`

**Interfaces:**
- Produces: rule id `dabay6/type-file-in-types-folder`, message id `notInTypesFolder`. `error` in `withTypescript` (not in the tests-off block).

- [ ] **Step 1: Write the failing test**

Create `__tests__/type-file-in-types-folder.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/type-file-in-types-folder.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('type-file-in-types-folder', rule, {
  invalid: [
    {
      code: 'export type Foo = string;',
      errors: [{ messageId: 'notInTypesFolder' }],
      filename: 'src/components/foo.type.ts',
    },
    {
      code: 'export type Foo = string;',
      errors: [{ messageId: 'notInTypesFolder' }],
      filename: 'foo.type.ts',
    },
  ],
  valid: [
    // Directly under types/
    { code: 'export type Foo = string;', filename: 'src/types/foo.type.ts' },
    // Nested grouping under types/
    { code: 'export type Foo = string;', filename: 'src/types/math/foo.type.ts' },
    { code: 'export type Foo = string;', filename: 'src/types/literals/foo.type.ts' },
    // Not a .type.ts file — rule does not apply.
    { code: 'export type Foo = string;', filename: 'src/components/foo.ts' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/type-file-in-types-folder.test.ts`
Expected: FAIL — cannot resolve the rule module.

- [ ] **Step 3: Write the rule**

Create `src/rules/type-file-in-types-folder.ts`:

```ts
import type { Rule } from 'eslint';

/**
 * A `*.type.ts` file must live under a `types/` directory at any depth, so
 * grouping subfolders (e.g. `types/math/`, `types/literals/`) are allowed.
 * `no-type-outside-type-file` enforces the `.type.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.type.ts')) {
      return {};
    }

    // Split on both path separators, drop the basename; a `types` segment
    // anywhere in the ancestor path satisfies the rule.
    const segments = filename.split(/[/\\]/).slice(0, -1);
    const inTypesFolder = segments.includes('types');

    return {
      Program(node) {
        if (!inTypesFolder) {
          context.report({ messageId: 'notInTypesFolder', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'A .type.ts file must live under a types/ folder' },
    messages: {
      notInTypesFolder:
        'A `.type.ts` file must live under a `types/` folder (any depth); move it into a `types/` directory.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in the plugin**

In `src/plugin.ts` add (alphabetical — after `require-jsdoc-public`? no: `type-…` sorts after `schema-one-per-file`, at the end):

```ts
import typeFileInTypesFolder from './rules/type-file-in-types-folder.ts';
```
```ts
    'type-file-in-types-folder': typeFileInTypesFolder,
```
(Place last in the `rules` map, after `schema-one-per-file`.)

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/type-file-in-types-folder.test.ts`
Expected: PASS (6 cases).

- [ ] **Step 6: Wire into `withTypescript`**

In `src/typescript.ts` `dabay6/typescript` block's `rules`, add (after `dabay6/schema-one-per-file`):

```ts
        'dabay6/type-file-in-types-folder': 'error',
```
Do **not** add it to the `dabay6/tests` block (stays on).

- [ ] **Step 7: Add preset assertion**

In `__tests__/typescript-preset.test.ts` first test add:

```ts
    expect(r['dabay6/type-file-in-types-folder']).toEqual([2]);
```

- [ ] **Step 8: Run the affected tests**

Run: `npx vitest run __tests__/type-file-in-types-folder.test.ts __tests__/typescript-preset.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/rules/type-file-in-types-folder.ts __tests__/type-file-in-types-folder.test.ts src/plugin.ts src/typescript.ts __tests__/typescript-preset.test.ts
git commit -m "$(printf 'feat!: add dabay6/type-file-in-types-folder rule (#34)\n\nA .type.ts file must live under a types/ directory at any depth\n(nested grouping subfolders allowed). error in withTypescript.\n\nBREAKING CHANGE: new error-level rule surfaces violations in consumers.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 4: `dabay6/props-name-suffix` (#34.4)

**Files:**
- Create: `src/rules/props-name-suffix.ts`
- Create: `__tests__/props-name-suffix.test.ts`
- Modify: `src/plugin.ts`
- Modify: `src/react.ts` (a `dabay6/react-props` rules block for `**/*.props.ts`, plus a tests-off entry)
- Modify: `__tests__/react.test.ts`

**Interfaces:**
- Consumes: `NamedDecl` (`{ id?: { name?: string } }`), `ParentNode` (`{ parent?: ParentNode | null; type?: string }`).
- Produces: rule id `dabay6/props-name-suffix`, message id `notPropsSuffix`. `error` in `withReact`, `off` in the shared test block.

- [ ] **Step 1: Write the failing test**

Create `__tests__/props-name-suffix.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/props-name-suffix.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('props-name-suffix', rule, {
  invalid: [
    {
      code: 'export type Foo = { a: string };',
      errors: [{ messageId: 'notPropsSuffix' }],
      filename: 'foo.props.ts',
    },
    {
      code: 'export interface Bar { a: string }',
      errors: [{ messageId: 'notPropsSuffix' }],
      filename: 'bar.props.ts',
    },
  ],
  valid: [
    { code: 'export type FooProps = { a: string };', filename: 'foo.props.ts' },
    { code: 'export interface BarProps { a: string }', filename: 'bar.props.ts' },
    // Non-exported helper types in a props file are out of scope.
    { code: 'type Local = { a: string };', filename: 'foo.props.ts' },
    // Not a .props.ts file — rule does not apply.
    { code: 'export type Foo = { a: string };', filename: 'foo.ts' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/props-name-suffix.test.ts`
Expected: FAIL — cannot resolve the rule module.

- [ ] **Step 3: Write the rule**

Create `src/rules/props-name-suffix.ts`:

```ts
import type { Rule } from 'eslint';

import type { NamedDecl } from '@/rules/types/named-decl.type.ts';
import type { ParentNode } from '@/rules/types/parent-node.type.ts';

/**
 * In a `*.props.ts` file, a top-level exported `type` or `interface` name must
 * end in `Props` (rules/react.md §Props). Non-exported helper types are out of
 * scope.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.props.ts')) {
      return {};
    }

    const visit = (node: Rule.Node) => {
      const parent = (node as unknown as ParentNode).parent;

      // Top-level exported form: `export type X = …` / `export interface X {}`.
      if (parent?.type !== 'ExportNamedDeclaration') {
        return;
      }
      const name = (node as unknown as NamedDecl).id?.name;

      if (typeof name === 'string' && !name.endsWith('Props')) {
        context.report({ data: { name }, messageId: 'notPropsSuffix', node });
      }
    };

    return {
      TSInterfaceDeclaration: visit,
      TSTypeAliasDeclaration: visit,
    };
  },
  meta: {
    docs: { description: 'A props type name must end in Props' },
    messages: {
      notPropsSuffix: 'Props type `{{name}}` must end in `Props`; rename it (e.g. `{{name}}Props`).',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in the plugin**

In `src/plugin.ts` add (alphabetical — after `one-type-per-type-file`, before `require-jsdoc-internal`):

```ts
import propsNameSuffix from './rules/props-name-suffix.ts';
```
```ts
    'props-name-suffix': propsNameSuffix,
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/props-name-suffix.test.ts`
Expected: PASS (6 cases).

- [ ] **Step 6: Wire into `withReact`**

In `src/react.ts`, add a new config block to the `tseslint.config(...)` call, after the `dabay6/react` block, scoped to props files:

```ts
    {
      files: ['**/*.props.ts'],
      name: 'dabay6/react-props',
      plugins: { dabay6: dabay6Plugin },
      rules: {
        'dabay6/props-name-suffix': 'error',
      },
    },
```

Add the import at the top of `src/react.ts`:

```ts
import { dabay6Plugin } from './plugin.ts';
```

Also disable it in test files: add a block after `dabay6/react-props`:

```ts
    {
      files: TEST_GLOBS,
      name: 'dabay6/react-props-tests-off',
      rules: {
        'dabay6/props-name-suffix': 'off',
      },
    },
```
(`TEST_GLOBS` is already imported in `src/react.ts`.)

- [ ] **Step 7: Add preset assertions**

In `__tests__/react.test.ts` add:

```ts
  test('wires props-name-suffix at error for *.props.ts', () => {
    const cfg = withReact({ tsconfigRootDir: ROOT });
    const block = cfg.find((c) => { return c.rules?.['dabay6/props-name-suffix'] === 'error' });

    expect(block).toBeTruthy();
    expect(block!.files).toContain('**/*.props.ts');
  });
```

- [ ] **Step 8: Run the affected tests**

Run: `npx vitest run __tests__/props-name-suffix.test.ts __tests__/react.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/rules/props-name-suffix.ts __tests__/props-name-suffix.test.ts src/plugin.ts src/react.ts __tests__/react.test.ts
git commit -m "$(printf 'feat!: add dabay6/props-name-suffix rule (#34)\n\nIn a *.props.ts file, exported type/interface names must end in Props.\nerror in withReact, off in test files. The library props-field JSDoc\nsub-item is intentionally deferred.\n\nBREAKING CHANGE: new error-level rule surfaces violations in consumers.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 5: `dabay6/hook-naming` (#34.3)

**Files:**
- Create: `src/rules/hook-naming.ts`
- Create: `__tests__/hook-naming.test.ts`
- Modify: `src/plugin.ts`
- Modify: `src/typescript.ts` (main rules block only — stays on in tests)
- Modify: `__tests__/typescript-preset.test.ts`

**Interfaces:**
- Consumes: `NamedDecl`, `ParentNode`, `InitNode` (`{ init?: { type?: string } | null; value?: … }`).
- Produces: rule id `dabay6/hook-naming`, message ids `filenameContainsUse` and `exportNotUsePrefixed`. `error` in `withTypescript`.

**Design note (implements the spec's open item):** "filename must not contain `use`" is implemented as **must not start with the redundant `use` prefix** — `/^use(?:-|[A-Z])/` on the stem before `.hook.ts`. This flags `useAuth.hook.ts` / `use-auth.hook.ts` (redundant, since `.hook.ts` already marks it) while not false-flagging legitimate stems that merely contain the letters `use` (`mouse.hook.ts`, `pause.hook.ts`). Every top-level **exported** function / arrow-const must be `use`-prefixed (`/^use[A-Z]/`).

- [ ] **Step 1: Write the failing test**

Create `__tests__/hook-naming.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/hook-naming.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('hook-naming', rule, {
  invalid: [
    // Filename carries the redundant use prefix (camel and kebab forms).
    {
      code: 'export const useAuth = () => {};',
      errors: [{ messageId: 'filenameContainsUse' }],
      filename: 'useAuth.hook.ts',
    },
    {
      code: 'export const useAuth = () => {};',
      errors: [{ messageId: 'filenameContainsUse' }],
      filename: 'use-auth.hook.ts',
    },
    // Exported function/arrow not use-prefixed.
    {
      code: 'export function getAuth() {}',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.ts',
    },
    {
      code: 'export const getAuth = () => {};',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.ts',
    },
  ],
  valid: [
    // Correct: stem has no use prefix, export is use-prefixed.
    { code: 'export const useAuth = () => {};', filename: 'auth.hook.ts' },
    { code: 'export function useAuth() {}', filename: 'auth.hook.ts' },
    // Stem merely contains the letters "use" — not the prefix.
    { code: 'export const useMouse = () => {};', filename: 'mouse.hook.ts' },
    // Non-function exports (types/consts) are not name-checked.
    { code: 'export const MAX = 5;', filename: 'auth.hook.ts' },
    { code: 'export type Foo = string;', filename: 'auth.hook.ts' },
    // Not a .hook.ts file — rule does not apply.
    { code: 'export const getAuth = () => {};', filename: 'auth.ts' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/hook-naming.test.ts`
Expected: FAIL — cannot resolve the rule module.

- [ ] **Step 3: Write the rule**

Create `src/rules/hook-naming.ts`:

```ts
import type { Rule } from 'eslint';

import type { InitNode } from '@/rules/types/init-node.type.ts';
import type { NamedDecl } from '@/rules/types/named-decl.type.ts';
import type { ParentNode } from '@/rules/types/parent-node.type.ts';

/** Returns the final path segment (basename) of a filename. */
const basename = (filename: string): string => {
  const segments = filename.split(/[/\\]/);

  return segments[segments.length - 1] ?? '';
};

/** True when `name` follows the hook naming convention (`useX…`). */
const isHookName = (name: string | undefined): boolean => {
  return typeof name === 'string' && /^use[A-Z]/.test(name);
};

/** True when a `FunctionDeclaration`'s parent is an export declaration. */
const isFnExported = (node: Rule.Node): boolean => {
  const parent = (node as unknown as ParentNode).parent;

  return parent?.type === 'ExportNamedDeclaration' || parent?.type === 'ExportDefaultDeclaration';
};

/** True when a `VariableDeclarator`'s enclosing declaration is exported. */
const isVarExported = (node: Rule.Node): boolean => {
  const varDecl = (node as unknown as ParentNode).parent; // VariableDeclaration

  if (varDecl?.type !== 'VariableDeclaration') return false;

  return varDecl.parent?.type === 'ExportNamedDeclaration';
};

/**
 * Hook file conventions (rules/react.md §Hooks), active only in `*.hook.ts`
 * files:
 * - the filename stem (before `.hook.ts`) must not start with the redundant
 *   `use` prefix — `useAuth.hook.ts` / `use-auth.hook.ts` → `auth.hook.ts`;
 *   the `.hook.ts` suffix already marks the file as a hook. Stems that merely
 *   contain the letters `use` (`mouse.hook.ts`) are fine.
 * - every top-level exported function or arrow/function-const must be
 *   `use`-prefixed. Non-function exports (types, constants) are not checked.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.hook.ts')) {
      return {};
    }

    const stem = basename(filename).slice(0, -'.hook.ts'.length);
    const filenameHasUsePrefix = /^use(?:-|[A-Z])/.test(stem);

    const reportBadName = (name: string | undefined, node: Rule.Node) => {
      if (!isHookName(name)) {
        context.report({ data: { name: name ?? '(anonymous)' }, messageId: 'exportNotUsePrefixed', node });
      }
    };

    return {
      FunctionDeclaration(node) {
        if (isFnExported(node)) {
          reportBadName((node as unknown as NamedDecl).id?.name, node);
        }
      },
      Program(node) {
        if (filenameHasUsePrefix) {
          context.report({ messageId: 'filenameContainsUse', node });
        }
      },
      VariableDeclarator(node) {
        if (!isVarExported(node)) return;

        const initType = (node as unknown as InitNode).init?.type;

        if (initType !== 'ArrowFunctionExpression' && initType !== 'FunctionExpression') return;

        reportBadName((node as unknown as NamedDecl).id?.name, node);
      },
    };
  },
  meta: {
    docs: { description: 'Hook file naming: no redundant use prefix in the filename; exported hooks are use-prefixed' },
    messages: {
      exportNotUsePrefixed: 'Exported hook `{{name}}` must be `use`-prefixed (e.g. `use{{name}}`).',
      filenameContainsUse:
        'A `.hook.ts` filename must not start with the redundant `use` prefix; drop it (e.g. `auth.hook.ts`).',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in the plugin**

In `src/plugin.ts` add (alphabetical — after `dts-in-typings`, before `named-hook-return-type`):

```ts
import hookNaming from './rules/hook-naming.ts';
```
```ts
    'hook-naming': hookNaming,
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/hook-naming.test.ts`
Expected: PASS (10 cases).

- [ ] **Step 6: Wire into `withTypescript`**

In `src/typescript.ts` `dabay6/typescript` block's `rules`, add (after `dabay6/dts-in-typings`):

```ts
        'dabay6/hook-naming': 'error',
```
Do **not** add it to the `dabay6/tests` block.

- [ ] **Step 7: Add preset assertion**

In `__tests__/typescript-preset.test.ts` first test add:

```ts
    expect(r['dabay6/hook-naming']).toEqual([2]);
```

- [ ] **Step 8: Run the affected tests**

Run: `npx vitest run __tests__/hook-naming.test.ts __tests__/typescript-preset.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/rules/hook-naming.ts __tests__/hook-naming.test.ts src/plugin.ts src/typescript.ts __tests__/typescript-preset.test.ts
git commit -m "$(printf 'feat!: add dabay6/hook-naming rule (#34)\n\nIn *.hook.ts files: filename must not start with the redundant use\nprefix, and every exported function/arrow must be use-prefixed.\nerror in withTypescript.\n\nBREAKING CHANGE: new error-level rule surfaces violations in consumers.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 6: `@typescript-eslint/naming-convention` (#32)

**Files:**
- Modify: `src/typescript.ts` (main rules block)
- Modify: `__tests__/typescript-preset.test.ts`

**Interfaces:**
- Produces: `@typescript-eslint/naming-convention` wired at `error` with three selectors (`typeLike`, `enumMember`, `variable`) plus a `destructured` carve-out, in `withTypescript`.

- [ ] **Step 1: Write the failing preset test**

In `__tests__/typescript-preset.test.ts`, add a new test inside `describe('withTypescript preset severities', …)`:

```ts
  test('wires @typescript-eslint/naming-convention with typeLike/enumMember/variable selectors', async () => {
    const eslint = new ESLint({
      overrideConfig: withTypescript({ tsconfigRootDir: FIXTURES_ROOT }) as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    const r = await getResolvedRules(eslint, path.join(PKG_ROOT, 'src', 'plugin.ts'));
    const nc = r['@typescript-eslint/naming-convention'];

    expect(nc[0]).toBe(2); // error
    const selectors = (nc.slice(1) as Array<{ selector: string }>).map((s) => { return s.selector });

    expect(selectors).toContain('typeLike');
    expect(selectors).toContain('enumMember');
    expect(selectors).toContain('variable');
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/typescript-preset.test.ts`
Expected: FAIL — `nc` is `undefined` (rule not wired yet).

- [ ] **Step 3: Wire the rule**

In `src/typescript.ts`, in the `dabay6/typescript` block's `rules`, add under the `// TYPESCRIPT` group (alphabetically among the `@typescript-eslint/*` entries, e.g. after `@typescript-eslint/consistent-type-imports`):

```ts
        '@typescript-eslint/naming-convention': [
          'error',
          { format: ['PascalCase'], selector: 'typeLike' },
          { format: ['PascalCase'], selector: 'enumMember' },
          // Destructured bindings are named by their source; do not enforce a format.
          { format: null, modifiers: ['destructured'], selector: 'variable' },
          // Variables are camelCase, PascalCase (components/schemas), or UPPER_CASE
          // (constants); leading underscore allowed. Deliberately lenient to avoid noise.
          { format: ['camelCase', 'PascalCase', 'UPPER_CASE'], leadingUnderscore: 'allow', selector: 'variable' },
        ],
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/typescript-preset.test.ts`
Expected: PASS.

- [ ] **Step 5: Verify no self-lint regression**

Run: `npm run build && npx eslint src`
Expected: no new `@typescript-eslint/naming-convention` errors. If any fire in `src/`, fix the offending name (rename) — do not weaken the rule.

- [ ] **Step 6: Commit**

```bash
git add src/typescript.ts __tests__/typescript-preset.test.ts
git commit -m "$(printf 'feat!: enforce PascalCase type names and enum members (#32)\n\nWires @typescript-eslint/naming-convention: typeLike + enumMember\nPascalCase, variable camelCase/PascalCase/UPPER_CASE (destructured\nexempt). error in withTypescript.\n\nBREAKING CHANGE: new error-level rule surfaces violations in consumers.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 7: Extend `require-jsdoc-*` to types, schemas, and constants (#30)

**Files:**
- Modify: `src/rules/jsdoc-classify.ts` (add `isDocumentableDeclaration`, `isSchemaConst`; extend `isPublic`)
- Modify: `src/rules/require-jsdoc-public.ts`
- Modify: `src/rules/require-jsdoc-internal.ts`
- Modify: `__tests__/require-jsdoc-public.test.ts`
- Modify: `__tests__/require-jsdoc-internal.test.ts`

**Interfaces:**
- Consumes: existing `isModuleTopLevel` (internal), `InitNode`, `NamedDecl`, `ParentNode` from the classifier module's imports.
- Produces (exported from `jsdoc-classify.ts`):
  - `isDocumentableDeclaration(node: Rule.Node): boolean` — true for top-level `TSTypeAliasDeclaration`, `TSInterfaceDeclaration`, and top-level `VariableDeclarator` with a **non-function** init.
  - `isSchemaConst(node: Rule.Node): boolean` — true for a `VariableDeclarator` whose `id.name` ends in `Schema`.
  - extended `isPublic(node)` returns true for an exported `TSTypeAliasDeclaration` / `TSInterfaceDeclaration`.
- **Tier routing** (mutually exclusive):
  - `require-jsdoc-public` (error): exported functions/methods **plus** exported type aliases, interfaces, and `…Schema` consts.
  - `require-jsdoc-internal` (warn): non-exported functions/methods, non-exported types/interfaces/schemas, **and all plain (non-schema) top-level consts/variables (exported or not)**.

- [ ] **Step 1: Write the failing tests**

Append to `__tests__/require-jsdoc-public.test.ts` `invalid` array (exported type/interface/schema without JSDoc = error):

```ts
    { code: 'export type Foo = { a: string };', errors: [{ messageId: 'missingPublic' }], filename: 'foo.type.ts' },
    { code: 'export interface Bar { a: string }', errors: [{ messageId: 'missingPublic' }], filename: 'bar.type.ts' },
    { code: 'export const FooSchema = z.object({});', errors: [{ messageId: 'missingPublic' }], filename: 'foo.schema.ts' },
```

Append to its `valid` array (documented, non-exported, and plain consts are NOT public-tier):

```ts
    { code: '/** doc */\nexport type Foo = { a: string };', filename: 'foo.type.ts' },
    { code: 'type Foo = { a: string };', filename: 'foo.type.ts' },
    { code: 'export const MAX = 5;', filename: 'foo.ts' },
```

Append to `__tests__/require-jsdoc-internal.test.ts` `invalid` array (non-exported type + plain const, exported or not, without JSDoc = warn):

```ts
    { code: 'type Foo = { a: string };', errors: [{ messageId: 'missingInternal' }], filename: 'foo.type.ts' },
    { code: 'export const MAX = 5;', errors: [{ messageId: 'missingInternal' }], filename: 'foo.ts' },
    { code: 'const helper = 5;', errors: [{ messageId: 'missingInternal' }], filename: 'foo.ts' },
```

Append to its `valid` array (exported type is public-tier, not internal; documented cases pass):

```ts
    { code: 'export type Foo = { a: string };', filename: 'foo.type.ts' },
    { code: 'export const FooSchema = z.object({});', filename: 'foo.schema.ts' },
    { code: '/** doc */\nexport const MAX = 5;', filename: 'foo.ts' },
```

> Note: check the existing test files first — if they already `import` a shared fixture header, keep it. Only the array entries above are added.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run __tests__/require-jsdoc-public.test.ts __tests__/require-jsdoc-internal.test.ts`
Expected: FAIL — the new declaration kinds are not yet classified.

- [ ] **Step 3: Extend the classifier**

In `src/rules/jsdoc-classify.ts`:

(a) Add the `NamedDecl` import alongside the existing type imports:

```ts
import type { NamedDecl } from '@/rules/types/named-decl.type.ts';
```

(b) Add two exported helpers after `isDocumentableFunction`:

```ts
/**
 * Returns true when the node is a documentable non-function declaration:
 * a top-level `TSTypeAliasDeclaration`, a top-level `TSInterfaceDeclaration`,
 * or a top-level `VariableDeclarator` whose init is NOT a function/arrow
 * (function inits are covered by {@link isDocumentableFunction}).
 *
 * @param node - The ESLint rule node to test.
 * @returns True if the node is a documentable non-function declaration.
 */
export const isDocumentableDeclaration = (node: Rule.Node): boolean => {
  const nodeType = node.type;

  if (nodeType === 'TSTypeAliasDeclaration' || nodeType === 'TSInterfaceDeclaration') {
    return isModuleTopLevel(node);
  }

  if (nodeType === 'VariableDeclarator') {
    const initType = (node as unknown as InitNode).init?.type;
    const isArrowOrFn = initType === 'ArrowFunctionExpression' || initType === 'FunctionExpression';

    if (isArrowOrFn) return false;

    return isModuleTopLevel(node);
  }

  return false;
};

/**
 * Returns true when the node is a `VariableDeclarator` whose name carries the
 * dabay6 `Schema` suffix (a Zod schema const).
 *
 * @param node - The ESLint rule node to test.
 * @returns True if the node is a `…Schema`-named variable declarator.
 */
export const isSchemaConst = (node: Rule.Node): boolean => {
  if (node.type !== 'VariableDeclarator') return false;

  const name = (node as unknown as NamedDecl).id?.name;

  return typeof name === 'string' && name.endsWith('Schema');
};
```

(c) Extend `isPublic` — add this branch before the final `return false;`:

```ts
  if (nodeType === 'TSTypeAliasDeclaration' || nodeType === 'TSInterfaceDeclaration') {
    const parent = (node as unknown as ParentNode).parent;

    return parent?.type === 'ExportNamedDeclaration';
  }
```

> `ParentNode` and `InitNode` are already imported in `jsdoc-classify.ts`. Verify the imports list; add any that is missing.

- [ ] **Step 4: Re-wire `require-jsdoc-public`**

Replace the `create()` body of `src/rules/require-jsdoc-public.ts` with:

```ts
import { hasJsDoc, isDocumentableDeclaration, isDocumentableFunction, isPublic, isSchemaConst } from './jsdoc-classify.ts';

// … meta unchanged; only create() changes …
  create(context) {
    const check = (node: Rule.Node) => {
      if (hasJsDoc(node, context.sourceCode)) return;

      const publicFn = isDocumentableFunction(node) && isPublic(node);
      const isTypeOrInterface = node.type === 'TSTypeAliasDeclaration' || node.type === 'TSInterfaceDeclaration';
      const publicDecl =
        isDocumentableDeclaration(node) && isPublic(node) && (isTypeOrInterface || isSchemaConst(node));

      if (publicFn || publicDecl) {
        context.report({ messageId: 'missingPublic', node });
      }
    };

    return {
      FunctionDeclaration: check,
      MethodDefinition: check,
      PropertyDefinition: check,
      TSInterfaceDeclaration: check,
      TSTypeAliasDeclaration: check,
      VariableDeclarator: check,
    };
  },
```

> Note: for a `…Schema` `VariableDeclarator`, `isPublic` delegates to the existing exported-declarator check. For type aliases/interfaces, the `isPublic` branch added in Step 3 applies.

- [ ] **Step 5: Re-wire `require-jsdoc-internal`**

Replace the `create()` body of `src/rules/require-jsdoc-internal.ts` with:

```ts
import { hasJsDoc, isDocumentableDeclaration, isDocumentableFunction, isPublic, isSchemaConst } from './jsdoc-classify.ts';

// … meta unchanged; only create() changes …
  create(context) {
    const check = (node: Rule.Node) => {
      if (hasJsDoc(node, context.sourceCode)) return;

      // Functions/methods: internal = not public (existing behavior).
      if (isDocumentableFunction(node)) {
        if (!isPublic(node)) {
          context.report({ messageId: 'missingInternal', node });
        }

        return;
      }

      if (!isDocumentableDeclaration(node)) return;

      const isTypeOrInterface = node.type === 'TSTypeAliasDeclaration' || node.type === 'TSInterfaceDeclaration';

      // Types/interfaces/schemas: warn only when NOT exported (exported ones are
      // error-tier in require-jsdoc-public).
      if (isTypeOrInterface || isSchemaConst(node)) {
        if (!isPublic(node)) {
          context.report({ messageId: 'missingInternal', node });
        }

        return;
      }

      // Plain const/variable (non-schema, non-function): always warn.
      context.report({ messageId: 'missingInternal', node });
    };

    return {
      FunctionDeclaration: check,
      MethodDefinition: check,
      PropertyDefinition: check,
      TSInterfaceDeclaration: check,
      TSTypeAliasDeclaration: check,
      VariableDeclarator: check,
    };
  },
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run __tests__/require-jsdoc-public.test.ts __tests__/require-jsdoc-internal.test.ts`
Expected: PASS (existing + new cases).

- [ ] **Step 7: Run the full unit suite**

Run: `npx vitest run`
Expected: PASS (all rule + preset tests).

- [ ] **Step 8: Commit**

```bash
git add src/rules/jsdoc-classify.ts src/rules/require-jsdoc-public.ts src/rules/require-jsdoc-internal.ts __tests__/require-jsdoc-public.test.ts __tests__/require-jsdoc-internal.test.ts
git commit -m "$(printf 'feat!: extend require-jsdoc to types, schemas, and constants (#30)\n\nAdds isDocumentableDeclaration + isSchemaConst to jsdoc-classify and\nextends isPublic to exported types/interfaces. Exported types,\ninterfaces, and ...Schema consts require JSDoc at error; plain\nconstants/variables and non-exported declarations at warn.\n\nBREAKING CHANGE: exported types/interfaces/schemas now require JSDoc.\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

---

## Task 8: Docs, full gate, and release prep

**Files:**
- Modify: `README.md`
- Create: `docs/migrations/2026-07-08-v4-rule-coverage-audit.md`
- Modify (if needed): `src/**` to clear any self-lint error surfaced by the new rules.

- [ ] **Step 1: Run the full gate**

Run: `npm run typecheck && npm run test && npm run build && npm run lint`
Expected: all green. `build` must run before `lint` because self-lint (`eslint.config.mjs`) consumes the built `dist/`.

- [ ] **Step 2: Fix any self-lint errors**

If `eslint .` reports errors from the new rules on `src/`:
- `require-jsdoc-public` on an exported type/interface → add a `/** … */` block.
- `@typescript-eslint/naming-convention` → rename the offending identifier.
(Expected to be zero or near-zero: all `src/**/*.type.ts` files already carry JSDoc and live under `types/`; `warn`-level rules do not fail the gate.)
Re-run the gate until green. Commit any fixes:

```bash
git add -A && git commit -m "$(printf 'fix(config): satisfy new v4 rules in package source\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```
(Skip this commit if no source changes were needed.)

- [ ] **Step 3: Update the README**

In `README.md`, add the five new rules to the custom-rules list/table and note the extended `require-jsdoc-*` coverage and the new `@typescript-eslint/naming-convention` config. Match the existing rule-list format (find the section listing `dabay6/no-type-outside-type-file` etc. and add entries alphabetically):
- `dabay6/no-children-prop` — no `children` as a JSX prop (React).
- `dabay6/no-schema-outside-schema-file` — Zod schema consts live in `*.schema.ts`.
- `dabay6/type-file-in-types-folder` — `*.type.ts` files live under a `types/` folder.
- `dabay6/hook-naming` — `*.hook.ts` filename has no redundant `use` prefix; exported hooks are `use`-prefixed.
- `dabay6/props-name-suffix` — `*.props.ts` exported type/interface names end in `Props`.
- `require-jsdoc-public`/`-internal` now also cover types, interfaces, `…Schema` consts, and constants.
- `@typescript-eslint/naming-convention` — PascalCase type names + enum members.

- [ ] **Step 4: Write the migration note**

Create `docs/migrations/2026-07-08-v4-rule-coverage-audit.md` documenting: the v4.0.0 breaking bump, each new/extended rule, the severity of each, file-class scoping, and the recommended remediation (move schemas/types to their file classes, add JSDoc to exported types, rename off-convention identifiers). Reference issues #30, #32, #33, #34.

> If `docs/migrations/` does not exist, create it. Check for an existing migration note format under `docs/` first and match it.

- [ ] **Step 5: Re-run the gate**

Run: `npm run typecheck && npm run test && npm run build && npm run lint`
Expected: all green.

- [ ] **Step 6: Commit docs**

```bash
git add README.md docs/migrations/2026-07-08-v4-rule-coverage-audit.md
git commit -m "$(printf 'docs(config): document v4 rule-coverage audit rules (#30, #32, #33, #34)\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>')"
```

- [ ] **Step 7: Push and open the PR**

```bash
git push -u origin feat/rule-coverage-audit-rules
```
Open a PR to `main`. In the body: summarize the six rule changes, note v4.0.0 (breaking), link #30/#32/#33/#34, and flag the release-please major-bump verification (if it proposes < 4.0.0, add a `Release-As: 4.0.0` commit — see the release-please gotcha memory).

---

## Self-Review

**1. Spec coverage:**
- #34.1 → Task 2 ✓; #34.2 → Task 3 ✓; #34.3 → Task 5 ✓; #34.4 → Task 4 ✓ (library props-field JSDoc sub-item explicitly deferred, per spec Non-goals).
- #33 → Task 1 ✓.
- #32 → Task 6 ✓.
- #30 → Task 7 ✓ (severity table honored: exported type/interface/schema = error; plain const/var + non-exported = warn).
- Testing (unit + preset assertions) → in every task; full gate → Task 8.
- Release (v4.0.0, `feat!`, README, migration note, release-please verify) → Task 8.
- #31 and #37 correctly excluded (spec Non-goals).

**2. Placeholder scan:** No TBD/TODO/"add error handling"/"similar to Task N". Every code step shows complete code. ✓

**3. Type consistency:** `isDocumentableDeclaration`, `isSchemaConst`, extended `isPublic` are defined in Task 7 Step 3 and consumed with matching signatures in Steps 4–5. `isHookName` regex `/^use[A-Z]/` is consistent across `hook-naming` and the classifier. Message ids (`noChildrenProp`, `misplacedSchema`, `notInTypesFolder`, `notPropsSuffix`, `filenameContainsUse`/`exportNotUsePrefixed`) match between rule modules and their tests. Plugin map keys match wiring rule ids (`dabay6/<key>`). ✓
