# Deferred Type-Hygiene Custom Rules — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add five new custom ESLint rules to `@dabay6/eslint-config` and wire them at `error` in the factories, closing issue #2 (bumps the package to 1.1.0).

**Architecture:** Each rule is a `Rule.RuleModule` in `src/rules/`, registered in the `src/plugin.ts` barrel, RuleTester-tested in `__tests__/`, and wired at `error` in `withTypescript` (3 rules) or `withReact` (2 rules). Mirrors the three existing rules' shapes exactly.

**Tech Stack:** TypeScript, ESLint 9 flat config, `@typescript-eslint/parser`, vitest `RuleTester`, tsup, biome.

## Working location

All work in `F:/dabay6direct/eslint-config` on branch `feat/deferred-rules` (already created off the v1.0.0 main; the design spec is already committed there). `main` is protected — this lands via a PR with the `ci` check + Copilot review.

## Global Constraints

- Each rule file mirrors the existing `src/rules/one-type-per-type-file.ts` shape: `import type { Rule } from 'eslint';` … `const rule: Rule.RuleModule = { create, meta }; export default rule;`. TS-AST node access uses a local `TsAstNode`-style cast (estree's `Rule.Node` doesn't model TS/JSX nodes); `@typescript-eslint/no-explicit-any` is **off** in this config so minimal `as unknown as { … }` casts are fine.
- Each RuleTester test mirrors `__tests__/one-type-per-type-file.test.ts`: imports the rule via the `@/rules/<name>.ts` alias, wires `RuleTester.afterAll/describe/it/itOnly` for vitest.
- All five wired at `error`. **No `__tests__/` exemption** for any of them.
- Build before linting (dogfood eslint config imports the built `dist`). Use specific `git add <path>` (NOT `git add -A`).
- LF endings. Conventional Commits with the `Co-Authored-By` trailer.
- Gate per task: `npm test -- <filter>` for the rule; full gate (`npm run typecheck`, `npx biome check .`, `npm run build` then `npx eslint .`, `npm test`) at the end.

---

### Task 1: `no-type-suffix-in-name` rule

**Files:**
- Create: `src/rules/no-type-suffix-in-name.ts`
- Create: `__tests__/no-type-suffix-in-name.test.ts`
- Modify: `src/plugin.ts`

**Interfaces:**
- Produces: default-export `Rule.RuleModule`; barrel key `no-type-suffix-in-name`. Option: `{ allow?: string[] }`. Message id `typeSuffix`.

- [ ] **Step 1: Write the failing test** — `__tests__/no-type-suffix-in-name.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-type-suffix-in-name.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-type-suffix-in-name', rule, {
  valid: [
    { code: 'type Option = string;' },
    { code: 'export type UserCardStatus = { a: string };' },
    { code: 'interface Foo { a: number }' },
    { code: 'type MimeType = string;', options: [{ allow: ['MimeType'] }] },
  ],
  invalid: [
    { code: 'type OptionType = string;', errors: [{ messageId: 'typeSuffix' }] },
    { code: 'export interface UserType { a: number }', errors: [{ messageId: 'typeSuffix' }] },
    { code: 'type MimeType = string;', errors: [{ messageId: 'typeSuffix' }] },
  ],
});
```

- [ ] **Step 2: Run → fail.** `npm test -- no-type-suffix-in-name` → FAIL (module missing).

- [ ] **Step 3: Implement** — `src/rules/no-type-suffix-in-name.ts`:

```ts
import type { Rule } from 'eslint';

/** Minimal shape of a named TS declaration node at rule runtime. */
type NamedDecl = { id?: { name?: string } };

/**
 * Type and interface names must not end with the redundant `Type` suffix
 * (rules/typescript.md §Naming — `Option` not `OptionType`). Projects may
 * exempt names where `Type` is integral (e.g. `MimeType`) via the `allow`
 * option in their own eslint config.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const option = context.options[0] as { allow?: string[] } | undefined;
    const allow = new Set<string>(option?.allow ?? []);

    const visit = (node: Rule.Node) => {
      const name = (node as unknown as NamedDecl).id?.name;

      if (typeof name !== 'string' || !name.endsWith('Type') || allow.has(name)) {
        return;
      }
      context.report({ data: { name }, messageId: 'typeSuffix', node });
    };

    return {
      TSInterfaceDeclaration: visit,
      TSTypeAliasDeclaration: visit,
    };
  },
  meta: {
    docs: { description: "Type/interface names must not end with the redundant 'Type' suffix" },
    messages: {
      typeSuffix:
        "Type name '{{name}}' must not end with 'Type'; drop the redundant suffix (or add it to this rule's `allow` option if 'Type' is integral to the name).",
    },
    schema: [
      {
        additionalProperties: false,
        properties: { allow: { items: { type: 'string' }, type: 'array' } },
        type: 'object',
      },
    ],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in `src/plugin.ts`** — add the import and the rules-key (keep keys alphabetical):

```ts
import noTypeSuffixInName from './rules/no-type-suffix-in-name.ts';
```
and inside `rules: { … }`:
```ts
    'no-type-suffix-in-name': noTypeSuffixInName,
```

- [ ] **Step 5: Run → pass.** `npm test -- no-type-suffix-in-name` → PASS (7 cases). `npm run typecheck` → 0.

- [ ] **Step 6: Commit**
```bash
git add src/rules/no-type-suffix-in-name.ts __tests__/no-type-suffix-in-name.test.ts src/plugin.ts
git commit -F- <<'EOF'
feat(rules): add no-type-suffix-in-name (#2)

Flags type/interface names ending in the redundant `Type` suffix; per-project
`allow` option exempts integral names (e.g. MimeType).

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
```

---

### Task 2: `no-jsx-ternary` rule

**Files:**
- Create: `src/rules/no-jsx-ternary.ts`
- Create: `__tests__/no-jsx-ternary.test.ts`
- Modify: `src/plugin.ts`

**Interfaces:**
- Produces: default-export `Rule.RuleModule`; barrel key `no-jsx-ternary`. Message id `jsxTernary`.

- [ ] **Step 1: Write the failing test** — `__tests__/no-jsx-ternary.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-jsx-ternary.ts';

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

ruleTester.run('no-jsx-ternary', rule, {
  valid: [
    { code: 'const label = cond ? "a" : "b";', filename: 'x.tsx' },
    { code: 'const n = cond ? 1 : 2;', filename: 'x.tsx' },
  ],
  invalid: [
    { code: 'const x = cond ? <div /> : <span />;', filename: 'x.tsx', errors: [{ messageId: 'jsxTernary' }] },
    { code: 'const x = cond ? <div /> : null;', filename: 'x.tsx', errors: [{ messageId: 'jsxTernary' }] },
    { code: 'const x = cond ? null : <span />;', filename: 'x.tsx', errors: [{ messageId: 'jsxTernary' }] },
  ],
});
```

- [ ] **Step 2: Run → fail.** `npm test -- no-jsx-ternary` → FAIL.

- [ ] **Step 3: Implement** — `src/rules/no-jsx-ternary.ts`:

```ts
import type { Rule } from 'eslint';

/** Minimal shape of a ConditionalExpression's branches at rule runtime. */
type Ternary = { alternate?: { type?: string }; consequent?: { type?: string } };

/**
 * Do not use a ternary to render JSX (rules/react.md "No Ternaries for JSX
 * Rendering" — use a renderX function with `if` guards). Fires when either
 * branch is a JSXElement/JSXFragment; ternaries producing string/primitive
 * values are allowed.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const isJsx = (branch: { type?: string } | undefined): boolean => {
      return branch?.type === 'JSXElement' || branch?.type === 'JSXFragment';
    };

    return {
      ConditionalExpression(node) {
        const ternary = node as unknown as Ternary;

        if (isJsx(ternary.consequent) || isJsx(ternary.alternate)) {
          context.report({ messageId: 'jsxTernary', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'Do not use a ternary to conditionally render JSX' },
    messages: {
      jsxTernary: 'Do not use a ternary to render JSX; use a renderX function with if guards instead.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
```

- [ ] **Step 4: Register in `src/plugin.ts`** — `import noJsxTernary from './rules/no-jsx-ternary.ts';` and add `'no-jsx-ternary': noJsxTernary,` (alphabetical).

- [ ] **Step 5: Run → pass.** `npm test -- no-jsx-ternary` → PASS (5 cases). typecheck 0.

- [ ] **Step 6: Commit**
```bash
git add src/rules/no-jsx-ternary.ts __tests__/no-jsx-ternary.test.ts src/plugin.ts
git commit -F- <<'EOF'
feat(rules): add no-jsx-ternary (#2)

Flags ternaries whose branches are JSX (use a renderX function with if guards);
string/primitive-valued ternaries are allowed.

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
```

---

### Task 3: `dts-in-typings` rule

**Files:**
- Create: `src/rules/dts-in-typings.ts`
- Create: `__tests__/dts-in-typings.test.ts`
- Modify: `src/plugin.ts`

**Interfaces:**
- Produces: default-export `Rule.RuleModule`; barrel key `dts-in-typings`. Message id `dtsLocation`.

- [ ] **Step 1: Write the failing test** — `__tests__/dts-in-typings.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/dts-in-typings.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('dts-in-typings', rule, {
  valid: [
    { code: 'export type X = string;', filename: 'src/typings/env.d.ts' },
    { code: 'declare const x: number;', filename: 'typings/foo.d.ts' },
    { code: 'export type X = string;', filename: 'src/foo.ts' },
  ],
  invalid: [
    { code: 'declare const x: number;', filename: 'src/types/env.d.ts', errors: [{ messageId: 'dtsLocation' }] },
    { code: 'export {};', filename: 'src/env.d.ts', errors: [{ messageId: 'dtsLocation' }] },
  ],
});
```

- [ ] **Step 2: Run → fail.**

- [ ] **Step 3: Implement** — `src/rules/dts-in-typings.ts`:

```ts
import type { Rule } from 'eslint';

/**
 * Ambient declaration files (`.d.ts`) must live in a `typings/` directory
 * (rules/typescript.md §Global Type Declaration Files — `src/typings/`, not
 * `src/types/`). Reports once per misplaced file.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename.replace(/\\/g, '/');

    if (!filename.endsWith('.d.ts') || /(?:^|\/)typings\//.test(filename)) {
      return {};
    }

    return {
      Program(node) {
        context.report({ messageId: 'dtsLocation', node });
      },
    };
  },
  meta: {
    docs: { description: 'Ambient .d.ts files must live in a typings/ directory' },
    messages: {
      dtsLocation: 'Ambient .d.ts files must live in a typings/ directory (e.g. src/typings/), not here.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in `src/plugin.ts`** — `import dtsInTypings from './rules/dts-in-typings.ts';` and `'dts-in-typings': dtsInTypings,` (alphabetical — first key).

- [ ] **Step 5: Run → pass.** `npm test -- dts-in-typings` → PASS (5 cases). typecheck 0.

- [ ] **Step 6: Commit**
```bash
git add src/rules/dts-in-typings.ts __tests__/dts-in-typings.test.ts src/plugin.ts
git commit -F- <<'EOF'
feat(rules): add dts-in-typings (#2)

Flags ambient .d.ts files located outside a typings/ directory.

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
```

---

### Task 4: `schema-one-per-file` rule

**Files:**
- Create: `src/rules/schema-one-per-file.ts`
- Create: `__tests__/schema-one-per-file.test.ts`
- Modify: `src/plugin.ts`

**Interfaces:**
- Produces: default-export `Rule.RuleModule`; barrel key `schema-one-per-file`. Message id `extraSchema`.

- [ ] **Step 1: Write the failing test** — `__tests__/schema-one-per-file.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/schema-one-per-file.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('schema-one-per-file', rule, {
  valid: [
    { code: 'export const FooSchema = makeSchema();', filename: 'foo.schema.ts' },
    {
      code: 'export const FooSchema = makeSchema();\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.schema.ts',
    },
    { code: 'export const FooSchema = 1;\nexport const BarSchema = 2;', filename: 'foo.ts' },
  ],
  invalid: [
    {
      code: 'export const FooSchema = makeSchema();\nexport const BarSchema = makeSchema();',
      filename: 'foo.schema.ts',
      errors: [{ messageId: 'extraSchema' }],
    },
  ],
});
```

- [ ] **Step 2: Run → fail.**

- [ ] **Step 3: Implement** — `src/rules/schema-one-per-file.ts`:

```ts
import type { Rule } from 'eslint';

/** Minimal shape of an exported `const` declaration at rule runtime. */
type ExportDecl = {
  declaration?: { declarations?: Array<{ id?: { name?: string } }>; type?: string };
  parent?: { type?: string };
};

/**
 * A `.schema.ts` file may declare at most one Zod schema (rules/typescript.md
 * §Types — one schema, plus its inferred type, per file). Schemas are matched
 * by the dabay6 `Schema` naming suffix; the 2nd+ top-level exported `…Schema`
 * const is reported. The inferred `type` alias is not counted.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.schema.ts')) {
      return {};
    }

    let count = 0;

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        if (exportDecl.parent?.type !== 'Program' || exportDecl.declaration?.type !== 'VariableDeclaration') {
          return;
        }
        for (const declarator of exportDecl.declaration.declarations ?? []) {
          const name = declarator.id?.name;

          if (typeof name === 'string' && name.endsWith('Schema')) {
            count += 1;

            if (count > 1) {
              context.report({ messageId: 'extraSchema', node });
            }
          }
        }
      },
    };
  },
  meta: {
    docs: { description: 'A .schema.ts file may declare at most one Zod schema' },
    messages: {
      extraSchema: 'A .schema.ts file must declare exactly one schema; move this schema to its own .schema.ts file.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in `src/plugin.ts`** — `import schemaOnePerFile from './rules/schema-one-per-file.ts';` and `'schema-one-per-file': schemaOnePerFile,` (alphabetical).

- [ ] **Step 5: Run → pass.** `npm test -- schema-one-per-file` → PASS (4 cases). typecheck 0.

- [ ] **Step 6: Commit**
```bash
git add src/rules/schema-one-per-file.ts __tests__/schema-one-per-file.test.ts src/plugin.ts
git commit -F- <<'EOF'
feat(rules): add schema-one-per-file (#2)

In *.schema.ts files, flags the 2nd+ top-level exported `…Schema` const
(one schema + its inferred type per file).

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
```

---

### Task 5: `named-hook-return-type` rule

**Files:**
- Create: `src/rules/named-hook-return-type.ts`
- Create: `__tests__/named-hook-return-type.test.ts`
- Modify: `src/plugin.ts`

**Interfaces:**
- Produces: default-export `Rule.RuleModule`; barrel key `named-hook-return-type`. Message id `inlineHookReturn`.

- [ ] **Step 1: Write the failing test** — `__tests__/named-hook-return-type.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/named-hook-return-type.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('named-hook-return-type', rule, {
  valid: [
    { code: 'function useFoo(): UseFooResult { return x; }' },
    { code: 'const useBar = (): UseBarResult => x;' },
    { code: 'function notAHook(): { a: number } { return { a: 1 }; }' },
    { code: 'function useNoAnno() { return 1; }' },
  ],
  invalid: [
    { code: 'function useFoo(): { url: string } { return { url: "" }; }', errors: [{ messageId: 'inlineHookReturn' }] },
    { code: 'const useBar = (): { a: number } => ({ a: 1 });', errors: [{ messageId: 'inlineHookReturn' }] },
  ],
});
```

- [ ] **Step 2: Run → fail.**

- [ ] **Step 3: Implement** — `src/rules/named-hook-return-type.ts`:

```ts
import type { Rule } from 'eslint';

/** Minimal shape of a function node's return-type annotation at rule runtime. */
type FnNode = { returnType?: { typeAnnotation?: { type?: string } } };

const isHookName = (name: string | undefined): boolean => {
  return typeof name === 'string' && /^use[A-Z]/.test(name);
};

/**
 * A React hook's return type must be a named type, not an inline object literal
 * (rules/react.md §Hook Return Types). Fires when a `useX` function's
 * return-type annotation is an inline `TSTypeLiteral`. Missing annotations are
 * not flagged.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const checkInlineReturn = (node: Rule.Node) => {
      const returnType = (node as unknown as FnNode).returnType;

      if (returnType?.typeAnnotation?.type === 'TSTypeLiteral') {
        context.report({ messageId: 'inlineHookReturn', node });
      }
    };

    return {
      'VariableDeclarator > ArrowFunctionExpression, VariableDeclarator > FunctionExpression'(node: Rule.Node) {
        const parent = (node as unknown as { parent?: { id?: { name?: string } } }).parent;

        if (isHookName(parent?.id?.name)) {
          checkInlineReturn(node);
        }
      },
      FunctionDeclaration(node) {
        const name = (node as unknown as { id?: { name?: string } }).id?.name;

        if (isHookName(name)) {
          checkInlineReturn(node);
        }
      },
    };
  },
  meta: {
    docs: { description: "A hook's return type must be a named type, not an inline object literal" },
    messages: {
      inlineHookReturn:
        "A hook's return type must be a named type in its own .type.ts file, not an inline object literal.",
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 4: Register in `src/plugin.ts`** — `import namedHookReturnType from './rules/named-hook-return-type.ts';` and `'named-hook-return-type': namedHookReturnType,` (alphabetical).

- [ ] **Step 5: Run → pass.** `npm test -- named-hook-return-type` → PASS (6 cases). typecheck 0.

- [ ] **Step 6: Commit**
```bash
git add src/rules/named-hook-return-type.ts __tests__/named-hook-return-type.test.ts src/plugin.ts
git commit -F- <<'EOF'
feat(rules): add named-hook-return-type (#2)

Flags a useX hook whose return-type annotation is an inline object literal
(must be a named type). Missing annotations are not flagged.

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
```

---

### Task 6: Wire the five rules into the factories at `error`

**Files:**
- Modify: `src/typescript.ts` (main `dabay6/typescript` rules block)
- Modify: `src/react.ts` (the `dabay6/react` `**/*.tsx` block; import `dabay6Plugin`)
- Modify: `__tests__/typescript.test.ts`, `__tests__/react.test.ts` (config-introspection assertions)

**Interfaces:**
- Consumes: the five barrel rules (Tasks 1–5).
- Produces: the factories emit configs with the new rules at `error`.

- [ ] **Step 1: Write failing config-introspection assertions.** In `__tests__/typescript.test.ts`, add a test asserting the three TS rules are at `error` in the main (non-test) block:

```ts
test('wires the four new TS hygiene rules at error', () => {
  const cfg = withTypescript({ tsconfigRootDir: ROOT });
  const block = cfg.find((c) => c?.rules?.['dabay6/no-type-suffix-in-name'] === 'error');
  expect(block).toBeTruthy();
  expect(block!.rules!['dabay6/dts-in-typings']).toBe('error');
  expect(block!.rules!['dabay6/schema-one-per-file']).toBe('error');
  // named-hook-return-type lives in the TS block (not the .tsx-only React block)
  // so it also covers hooks declared in .hook.ts files.
  expect(block!.rules!['dabay6/named-hook-return-type']).toBe('error');
});
```

In `__tests__/react.test.ts`, add (only `no-jsx-ternary` is React/`.tsx`-specific):

```ts
test('wires no-jsx-ternary at error in the tsx block', () => {
  const cfg = withReact({ tsconfigRootDir: ROOT });
  const block = cfg.find((c) => c?.rules?.['dabay6/no-jsx-ternary'] === 'error');
  expect(block).toBeTruthy();
  expect(block!.plugins?.dabay6).toBeTruthy();
});
```

Run `npm test -- typescript react` → the two new tests FAIL.

- [ ] **Step 2: Wire into `src/typescript.ts`.** In the main `dabay6/typescript` block's `rules` object (where `dabay6/no-inline-object-type: 'error'` etc. live), add (keep alphabetical within the `dabay6/` group):

```ts
        'dabay6/dts-in-typings': 'error',
        'dabay6/named-hook-return-type': 'error',
        'dabay6/no-type-suffix-in-name': 'error',
        'dabay6/schema-one-per-file': 'error',
```

(Note: `named-hook-return-type` is wired here too — it is a TS-AST rule that fires only on `useX` functions and is harmless on non-React TS; wiring it in the always-applied `dabay6/typescript` block guarantees it runs for hook files in any project. `no-jsx-ternary` is JSX-only and goes in the React block instead — Step 3.)

- [ ] **Step 3: Wire into `src/react.ts`.** Add the import at the top (with the other internal imports):

```ts
import { dabay6Plugin } from './plugin.ts';
```

In the `dabay6/react` block (`files: ['**/*.tsx']`), add a `plugins` key registering dabay6 (so `dabay6/` rules resolve on `.tsx` independent of the TS block) and the JSX rule in `rules`:

```ts
      plugins: { dabay6: dabay6Plugin },
```
and in that block's `rules`:
```ts
        'dabay6/no-jsx-ternary': 'error',
```

(`plugins: { dabay6: dabay6Plugin }` re-registers the same plugin object — allowed in flat config since it is the identical reference.)

- [ ] **Step 4: Run → pass + dogfood.**
- `npm test -- typescript react` → the new assertions PASS.
- `npm run build` → OK.
- `npx eslint .` → **0 errors / 0 warnings** (the package's own source has no `…Type` names, no misplaced `.d.ts`, no `.schema.ts`, no `.tsx`/hooks, no JSX ternaries — so the five new rules surface nothing). If anything *does* surface, fix the source (do not disable).
- `npm run typecheck` → 0; `npx biome check .` → clean; `npm test` → all suites pass.

- [ ] **Step 5: Commit**
```bash
git add src/typescript.ts src/react.ts __tests__/typescript.test.ts __tests__/react.test.ts
git commit -F- <<'EOF'
feat(config): wire the five deferred rules at error (#2)

withTypescript adds no-type-suffix-in-name, dts-in-typings, schema-one-per-file,
named-hook-return-type; withReact adds no-jsx-ternary (and registers the dabay6
plugin in the tsx block). All at error.

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
```

---

### Task 7: README + full gate + PR

**Files:**
- Modify: `README.md` (document the five new rules + the `allow` option)

- [ ] **Step 1: Document the rules.** In `README.md`, add a short "Custom rules" subsection (or extend the existing one) listing all rules now shipped: the three from 1.0.0 plus `no-type-suffix-in-name` (note its `allow: string[]` option), `no-jsx-ternary`, `dts-in-typings`, `schema-one-per-file`, `named-hook-return-type`. One line each.

- [ ] **Step 2: Full gate.** From `F:/dabay6direct/eslint-config`:
- `npm run typecheck` → 0
- `npm run build` → OK
- `npx biome check .` → clean
- `npx eslint .` → 0 errors / 0 warnings
- `npm test` → all suites pass (the 8 existing + 5 new rule suites + the extended config tests)

- [ ] **Step 3: Commit, push, PR**
```bash
git add README.md
git commit -F- <<'EOF'
docs: document the five new custom rules (#2)

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF
git -c url.https://github.com/.insteadOf= -c credential.helper='!gh auth git-credential' push https://github.com/dabay6/eslint-config.git feat/deferred-rules:feat/deferred-rules
gh pr create --repo dabay6/eslint-config --base main --head feat/deferred-rules --title "feat: add the five deferred type-hygiene rules (#2)" --body-file <body file>
```
Expected: PR opens; CI (the `ci` ruleset) runs; on merge, release-please proposes **1.1.0** (five `feat` commits). Closes #2.

(Push uses the HTTPS workaround: a global git `insteadOf` rewrites `https://github.com` → SSH which hits the org's SAML SSO; neutralizing it + the gh credential helper pushes over true HTTPS. `main` is protected — merge needs the `ci` check green + a Copilot review.)
