# Import-path rules: no-import-dist and no-import-node-modules-by-path: implementation plan

**Goal:** Add `dabay6/no-import-dist` and `dabay6/no-import-node-modules-by-path`, ported from
eslint-plugin-antfu with attribution, and turn both on at `error` in every `withBase` preset as one
breaking release.

**Architecture:** Both rules share one helper, `moduleSpecifierVisitors`, which visits every module
reference the spec lists (IMP-0) and hands each statically known specifier to a callback. Each rule is a
plain `Rule.RuleModule` holding only its own test of the specifier, under a `/*! */` legal comment that
carries eslint-plugin-antfu's MIT notice. `dabay6Plugin` registers both, and the `enterprise/base` block in
`withBase` turns them on, so every preset built on it has them.

**Spec:** docs/specs/2026-11-08-antfu-rules-and-rule-docs-design.md

**Implements:** IMP-0 to IMP-8, IMP-2a

This is the second of the spec's four plans (STK-1). It ships as pull request 2, from its own branch,
`feat/import-path-rules`, stacked on pull request 1's `feat/antfu-rules-and-rule-docs`.

## Global constraints

- Pull request 2 is a major release: its breaking commit is `feat!:` with a `BREAKING CHANGE:` footer
  (STK-2), and the footer is the migration note IMP-8 describes.
- It merges with a merge commit, after pull request 1's release-please release pull request has merged
  (STK-2a).
- Before it is stacked on, it passes `npm run typecheck`, `npm test`, `npm run build`,
  `npm run typecheck:dist`, `npm run lint`, `npm run check:dist` and CI's commitlint job (STK-3). From
  this pull request on, the repository lints itself with the two new rules.
- Severity `error`, in the `enterprise/base` block, which every `withBase` preset includes (IMP-4).
- No autofix and no suggestions; both rules stay on in test files (IMP-2a).
- Specifiers are matched with forward slashes only (IMP-0).
- Only these two rules are credited to eslint-plugin-antfu (IMP-6, the spec's anti-goals).

## Decisions

- **One shared visitor helper** at `src/rules/helpers/module-specifiers.ts` (my call). IMP-0 gives both
  rules the same list of references, so the list is written once. The helper is this repository's own
  code, so it carries no legal comment; only the two rule files, which hold the ported tests of the
  specifier, do.
- **Reported node:** the specifier itself (the string or template literal), not the whole statement, so
  the editor underlines the path (my call; antfu reports the declaration).
- **`TSImportType` reads `source`**, the property typescript-eslint 8 provides (the older `argument` is
  deprecated). `TSExternalModuleReference` reads `expression`. Both go through one named type,
  `ModuleSourceHolder`, since the estree types don't have these nodes.
- **The commit the rules are ported from** is eslint-plugin-antfu's `main` at
  `dd881422981abf6257cf4b57eab6af0954523476`, the commit the sources were read at. Both rule files are
  unchanged there since `00f45b6` (2024-08-12).
- **`@stylistic/spaced-comment` accepts `!` as a marker** (my call). The rule as configured rejects
  `/*!` ("Expected space or tab after '/*'"), and IMP-5 requires that exact form, which esbuild keeps as
  a legal comment. The markers become `['/', '!']`. For consumers this only allows `/*!` and `//!`
  comments that were errors before, so it loosens the config and can't fail a lint run.
- **`check:dist` reads every file in `dist` as one text** and asserts that each rule's legal comment and
  eslint-plugin-antfu's copyright line (once for each rule) are in it. esbuild moves legal comments to
  the end of whichever chunk holds the rule, so the check doesn't depend on chunk names.
- **The history line says "New in v8."** Pull request 1 releases 7.3.0, and this major is 8.0.0.
- **README placement (IMP-6):** the two rows go into the "Custom rules" table in name order, after
  `no-children-prop`. The credits paragraph sits right under the table.
- **Branch name:** `feat/import-path-rules` (left to the builder by the spec).

## Review focus

- **A `.vue` file's `<script>`.** `enterprise/base` has no `files`, so it applies to every file another
  block matches, `.vue` included in `vue`. No test lints a `.vue` file with these rules; the rule-docs
  test checks `vue` through `src/x.ts`. Pinned by: nothing beyond that probe. A `.vue` case is worth
  adding only if review finds the rules missing there.
- **The legal comment surviving the bundle.** Pinned by Task 2's `check:dist` step, which fails when
  either comment or either copyright line is missing from `dist`.
- **A `require` that is not the global one** (`loader.require('./dist/x')`). Pinned by a valid case in
  each rule's test: only a bare `require` identifier is checked.
- **A specifier built at run time** (`'./dist/' + name`, a template with an expression). Pinned by valid
  cases in each rule's test.
- **The repository's own `eslint.config.mjs` imports `./dist`.** It is in the hard-coded global ignores
  (`**/eslint.config.mjs`), so `npm run lint` must stay clean. Pinned by Task 2's lint step.

### Task 1: The two rules and their shared visitor

**Implements:** IMP-0, IMP-1, IMP-2, IMP-2a, IMP-3, IMP-5, IMP-7

**Test:** `npx vitest run __tests__/no-import-dist.test.ts __tests__/no-import-node-modules-by-path.test.ts`

**Files:**
- Create: `src/rules/types/module-source-holder.type.ts`
- Create: `src/rules/types/specifier-check.type.ts`
- Create: `src/rules/helpers/module-specifiers.ts`
- Create: `src/rules/no-import-dist.ts`
- Create: `src/rules/no-import-node-modules-by-path.ts`
- Test: `__tests__/no-import-dist.test.ts`
- Test: `__tests__/no-import-node-modules-by-path.test.ts`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `moduleSpecifierVisitors(check)`, and the default exports of `src/rules/no-import-dist.ts`
  and `src/rules/no-import-node-modules-by-path.ts`, not yet registered.

- [ ] **Step 1: Write the failing tests**

```ts path=__tests__/no-import-dist.test.ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-import-dist.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-import-dist', rule, {
  invalid: [
    // import declarations, run-time and type-only
    {
      code: 'import { x } from \'../dist/x\';',
      errors: [{ data: { specifier: '../dist/x' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import \'./dist\';',
      errors: [{ data: { specifier: './dist' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import d from \'dist\';',
      errors: [{ data: { specifier: 'dist' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import { y } from \'./lib/dist/y\';',
      errors: [{ data: { specifier: './lib/dist/y' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import type { T } from \'../dist/t\';',
      errors: [{ data: { specifier: '../dist/t' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // export ... from declarations, run-time and type-only
    {
      code: 'export { z } from \'./dist/z\';',
      errors: [{ data: { specifier: './dist/z' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'export type { T } from \'./dist/t\';',
      errors: [{ data: { specifier: './dist/t' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'export * from \'../dist\';',
      errors: [{ data: { specifier: '../dist' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // import() with a string literal, and with a template literal that has no expressions
    {
      code: 'const lazy = import(\'../dist/lazy\');',
      errors: [{ data: { specifier: '../dist/lazy' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'const lazy = import(`../dist/lazy`);',
      errors: [{ data: { specifier: '../dist/lazy' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // require() and TypeScript's import x = require()
    {
      code: 'const cjs = require(\'./dist/index.cjs\');',
      errors: [{ data: { specifier: './dist/index.cjs' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import cjs = require(\'../dist/cjs\');',
      errors: [{ data: { specifier: '../dist/cjs' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // import('...') types
    {
      code: 'type T = import(\'./dist/t\').T;',
      errors: [{ data: { specifier: './dist/t' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
  ],
  valid: [
    // A package path names a published file of a dependency.
    { code: 'import \'pkg/dist/style.css\';', filename: 'a.ts' },
    // Absolute and alias specifiers are not reported (IMP-1).
    { code: 'import { x } from \'/abs/dist/x\';', filename: 'a.ts' },
    { code: 'import { x } from \'@/dist/x\';', filename: 'a.ts' },
    // `dist` must be a whole path segment.
    { code: 'import { x } from \'./distance\';', filename: 'a.ts' },
    { code: 'import { x } from \'./lib/distribution/x\';', filename: 'a.ts' },
    { code: 'import { x } from \'../src/x\';', filename: 'a.ts' },
    // A specifier built at run time is not checked.
    { code: 'const lazy = import(\'./dist/\' + name);', filename: 'a.ts' },
    { code: 'const lazy = import(`./dist/${name}`);', filename: 'a.ts' },
    { code: 'const cjs = require(name);', filename: 'a.ts' },
    // Only the bare `require` identifier is checked.
    { code: 'const cjs = loader.require(\'./dist/cjs\');', filename: 'a.ts' },
  ],
});
```

```ts path=__tests__/no-import-node-modules-by-path.test.ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-import-node-modules-by-path.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-import-node-modules-by-path', rule, {
  invalid: [
    // import declarations, relative and absolute, run-time and type-only
    {
      code: 'import { x } from \'../../node_modules/pkg/x\';',
      errors: [{ data: { specifier: '../../node_modules/pkg/x' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'import \'/repo/node_modules/pkg/index.js\';',
      errors: [{ data: { specifier: '/repo/node_modules/pkg/index.js' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'import type { T } from \'../node_modules/pkg/types\';',
      errors: [{ data: { specifier: '../node_modules/pkg/types' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // export ... from declarations, run-time and type-only
    {
      code: 'export { y } from \'./node_modules/pkg/y\';',
      errors: [{ data: { specifier: './node_modules/pkg/y' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'export type { T } from \'./node_modules/pkg/t\';',
      errors: [{ data: { specifier: './node_modules/pkg/t' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'export * from \'../node_modules/pkg\';',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // import() with a string literal, and with a template literal that has no expressions
    {
      code: 'const lazy = import(\'../node_modules/pkg/lazy\');',
      errors: [{ data: { specifier: '../node_modules/pkg/lazy' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'const lazy = import(`../node_modules/pkg/lazy`);',
      errors: [{ data: { specifier: '../node_modules/pkg/lazy' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // require() and TypeScript's import x = require()
    {
      code: 'const cjs = require(\'../node_modules/pkg\');',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'import cjs = require(\'../node_modules/pkg\');',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // import('...') types
    {
      code: 'type T = import(\'../node_modules/pkg\').T;',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
  ],
  valid: [
    // A package imported by its name, or by a path inside it.
    { code: 'import { x } from \'pkg\';', filename: 'a.ts' },
    { code: 'import type { T } from \'pkg/types\';', filename: 'a.ts' },
    { code: 'const cjs = require(\'pkg\');', filename: 'a.ts' },
    // `node_modules` must be a whole path segment.
    { code: 'import { x } from \'./node_modules_backup/x\';', filename: 'a.ts' },
    // A specifier built at run time is not checked.
    { code: 'const lazy = import(\'../node_modules/\' + name);', filename: 'a.ts' },
    { code: 'const lazy = import(`../node_modules/${name}`);', filename: 'a.ts' },
    { code: 'const cjs = require(name);', filename: 'a.ts' },
    // Only the bare `require` identifier is checked.
    { code: 'const cjs = loader.require(\'../node_modules/pkg\');', filename: 'a.ts' },
  ],
});
```

- [ ] **Step 2: Run them and watch them fail**

```bash
npx vitest run __tests__/no-import-dist.test.ts __tests__/no-import-node-modules-by-path.test.ts
```

Expected: both files fail to load, because `@/rules/no-import-dist.ts` and
`@/rules/no-import-node-modules-by-path.ts` do not exist yet.

- [ ] **Step 3: Write the two types and the shared visitor**

```ts path=src/rules/types/module-source-holder.type.ts
/**
 * The TypeScript nodes that hold a module specifier, which the estree types don't describe:
 * `TSExternalModuleReference` (in `import x = require('...')`) holds it in `expression`, and
 * `TSImportType` (an `import('...')` type) holds it in `source`.
 */
export type ModuleSourceHolder = { expression?: unknown; source?: unknown };
```

```ts path=src/rules/types/specifier-check.type.ts
import type { Rule } from 'eslint';

/**
 * Called with each statically known module specifier in a file: the node that holds it (a string or
 * template literal) and its text.
 */
export type SpecifierCheck = (source: Rule.Node, specifier: string) => void;
```

```ts path=src/rules/helpers/module-specifiers.ts
import type { Rule } from 'eslint';
import type { Expression } from 'estree';

import type { ModuleSourceHolder } from '@/rules/types/module-source-holder.type.ts';
import type { SpecifierCheck } from '@/rules/types/specifier-check.type.ts';

/**
 * The text of a module specifier that is known without running the code: a string literal, or a
 * template literal with no expressions.
 *
 * @param node - The node in specifier position
 * @returns The specifier, or undefined when it is built at run time
 */
const staticSpecifier = (node: unknown): string | undefined => {
  const source = node as Expression | null | undefined;

  if (source?.type === 'Literal') {
    return typeof source.value === 'string' ? source.value : undefined;
  }

  if (source?.type === 'TemplateLiteral' && source.expressions.length === 0) {
    return source.quasis[0]?.value.cooked ?? undefined;
  }

  return undefined;
};

/**
 * Visits every module reference a file makes: `import` and `export ... from` declarations (type-only
 * ones too), `import()`, a bare `require()` call, TypeScript's `import x = require('...')`, and
 * `import('...')` types. Each specifier known statically is passed to `check`; one built at run time
 * (a variable, a template literal with expressions) is skipped.
 *
 * @param check - Called with each specifier's node and text
 * @returns The rule listener to return from a rule's `create`
 */
export const moduleSpecifierVisitors = (check: SpecifierCheck): Rule.RuleListener => {
  /**
   * Passes a node's specifier to `check` when it is known statically.
   *
   * @param source - The node in specifier position
   */
  const visit = (source: unknown): void => {
    const specifier = staticSpecifier(source);

    if (specifier !== undefined) {
      check(source as Rule.Node, specifier);
    }
  };

  return {
    CallExpression(node) {
      if (node.callee.type === 'Identifier' && node.callee.name === 'require') {
        visit(node.arguments[0]);
      }
    },
    ExportAllDeclaration(node) {
      visit(node.source);
    },
    ExportNamedDeclaration(node) {
      visit(node.source);
    },
    ImportDeclaration(node) {
      visit(node.source);
    },
    ImportExpression(node) {
      visit(node.source);
    },
    TSExternalModuleReference(node: Rule.Node) {
      visit((node as unknown as ModuleSourceHolder).expression);
    },
    TSImportType(node: Rule.Node) {
      visit((node as unknown as ModuleSourceHolder).source);
    },
  };
};
```

- [ ] **Step 4: Write the two rules**

```ts path=src/rules/no-import-dist.ts
/*!
 * dabay6/no-import-dist is ported from the no-import-dist rule of eslint-plugin-antfu
 * (https://github.com/antfu/eslint-plugin-antfu), commit dd881422981abf6257cf4b57eab6af0954523476.
 *
 * MIT License
 *
 * Copyright (c) 2021-PRESENT Anthony Fu <https://github.com/antfu>
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { Rule } from 'eslint';

import { moduleSpecifierVisitors } from './helpers/module-specifiers.ts';

/** A `dist` path segment: `/dist` followed by `/` or the end of the specifier. */
const DIST_SEGMENT = /\/dist(?:\/|$)/;

/**
 * Whether a specifier points into a local `dist` folder: exactly `dist`, or a specifier starting with
 * `.` that has a `dist` path segment. Package, absolute and alias specifiers are left alone.
 *
 * @param specifier - The module specifier
 * @returns True when it points into a local `dist` folder
 */
const isLocalDist = (specifier: string): boolean => {
  return specifier === 'dist' || (specifier.startsWith('.') && DIST_SEGMENT.test(specifier));
};

/**
 * Disallow importing from a local `dist` folder. Build output is generated, may be stale or missing,
 * and ties the importing file to how the project is built; import the source instead.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return moduleSpecifierVisitors((source, specifier) => {
      if (isLocalDist(specifier)) {
        context.report({ data: { specifier }, messageId: 'noImportDist', node: source });
      }
    });
  },
  meta: {
    docs: {
      description: 'Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead',
    },
    messages: {
      noImportDist: 'Do not import from a local `dist` folder: `{{specifier}}`. Import the source instead.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

```ts path=src/rules/no-import-node-modules-by-path.ts
/*!
 * dabay6/no-import-node-modules-by-path is ported from the no-import-node-modules-by-path rule of eslint-plugin-antfu
 * (https://github.com/antfu/eslint-plugin-antfu), commit dd881422981abf6257cf4b57eab6af0954523476.
 *
 * MIT License
 *
 * Copyright (c) 2021-PRESENT Anthony Fu <https://github.com/antfu>
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { Rule } from 'eslint';

import { moduleSpecifierVisitors } from './helpers/module-specifiers.ts';

/**
 * Disallow importing a package by a path through `node_modules`, relative or absolute. Such a path
 * depends on where the package manager put the package; import it by its package name instead.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return moduleSpecifierVisitors((source, specifier) => {
      if (specifier.includes('/node_modules/')) {
        context.report({ data: { specifier }, messageId: 'noImportNodeModulesByPath', node: source });
      }
    });
  },
  meta: {
    docs: {
      description: 'Do not import a package by a path through `node_modules`; import it by its package name',
    },
    messages: {
      noImportNodeModulesByPath:
        'Do not import by a path through `node_modules`: `{{specifier}}`. Import the package by its name instead.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
```

- [ ] **Step 5: Run the tests and watch them pass**

```bash
npx vitest run __tests__/no-import-dist.test.ts __tests__/no-import-node-modules-by-path.test.ts
```

Expected: both files pass: 23 tests in `no-import-dist` and 19 in `no-import-node-modules-by-path`.

- [ ] **Step 6: Typecheck**

```bash
npm run typecheck
```

Expected: exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/rules/types/module-source-holder.type.ts src/rules/types/specifier-check.type.ts src/rules/helpers/module-specifiers.ts src/rules/no-import-dist.ts src/rules/no-import-node-modules-by-path.ts __tests__/no-import-dist.test.ts __tests__/no-import-node-modules-by-path.test.ts
git commit -m "feat: add rules against importing from dist or node_modules by path"
```

Expected: the commit hooks pass and the commit is made.

### Task 2: Register the rules, turn them on in every preset, and document them

**Implements:** IMP-4, IMP-5, IMP-6, IMP-7, IMP-8

**Test:** `npx vitest run __tests__/import-path-rules-wiring.test.ts __tests__/index.test.ts __tests__/rule-docs.test.ts __tests__/rule-docs-url.test.ts`

**Files:**
- Modify: `src/plugin.ts`
- Modify: `src/base.ts`
- Modify: `scripts/check-dist.mjs`
- Modify: `README.md`
- Create: `src/rules/no-import-dist.md`
- Create: `src/rules/no-import-node-modules-by-path.md`
- Test: `__tests__/import-path-rules-wiring.test.ts`
- Test: `__tests__/index.test.ts`

**Interfaces:**
- Consumes: the default exports of `src/rules/no-import-dist.ts` and
  `src/rules/no-import-node-modules-by-path.ts` (Task 1).
- Produces: `dabay6Plugin.rules['no-import-dist']` and `['no-import-node-modules-by-path']`, both at
  `error` in the `enterprise/base` block.

- [ ] **Step 1: Write the failing tests**

```ts path=__tests__/import-path-rules-wiring.test.ts
import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';
import { dabay6Plugin } from '@/plugin.ts';
import { withTypescript } from '@/typescript.ts';

/** Package root: ESLint's working directory, and the base of every probe path. */
const PKG_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/** A project with a `tsconfig.json` and no path alias. */
const NO_ALIAS_ROOT = fileURLToPath(new URL('./fixtures/alias-ts-nopaths', import.meta.url));

/** The two import-path rules. */
const RULES = ['no-import-dist', 'no-import-node-modules-by-path'];

/** What `calculateConfigForFile` resolves for one file, as far as this test reads it. */
type ResolvedConfig = { rules?: Record<string, unknown[]> };

/**
 * The severity a config gives a rule for a file.
 *
 * @param config - The config array
 * @param file - The file's path from the package root
 * @param rule - The rule's name, without the `dabay6/` prefix
 * @returns The numeric severity, or undefined when the rule is not set
 */
const severityOf = async (config: unknown, file: string, rule: string): Promise<unknown> => {
  const engine = new ESLint({
    cwd: PKG_ROOT,
    overrideConfig: config as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const resolved = (await engine.calculateConfigForFile(path.join(PKG_ROOT, file))) as ResolvedConfig | undefined;

  return resolved?.rules?.[`dabay6/${rule}`]?.[0];
};

describe('import-path rules wiring (IMP-4)', () => {
  test.each(RULES)('%s is registered in the dabay6 plugin', (rule) => {
    expect(dabay6Plugin.rules[rule]).toBeDefined();
  });

  test.each(RULES)('%s is on at error for JavaScript files in withBase, inside and outside src', async (rule) => {
    const config = withBase({ tsconfigRootDir: NO_ALIAS_ROOT });

    expect(await severityOf(config, 'src/x.js', rule)).toBe(2);
    expect(await severityOf(config, 'scripts/x.mjs', rule)).toBe(2);
    expect(await severityOf(config, 'x.cjs', rule)).toBe(2);
  });

  test.each(RULES)('%s is on at error for TypeScript files, test files included, in withTypescript', async (rule) => {
    const config = withTypescript({ tsconfigRootDir: NO_ALIAS_ROOT });

    expect(await severityOf(config, 'src/x.ts', rule)).toBe(2);
    expect(await severityOf(config, 'src/__tests__/x.test.ts', rule)).toBe(2);
  });

  test('spaced-comment accepts a /*! legal comment (IMP-5)', () => {
    const block = withBase({ tsconfigRootDir: NO_ALIAS_ROOT }).find((config) => {
      return config.name === 'enterprise/base';
    });

    expect(block?.rules?.['@stylistic/spaced-comment']).toEqual(['error', 'always', { markers: ['/', '!'] }]);
  });
});
```

```ts edit path=__tests__/index.test.ts
<<<<<<< find
        'no-children-prop',
        'no-inferred-type-from-private-schema',
=======
        'no-children-prop',
        'no-import-dist',
        'no-import-node-modules-by-path',
        'no-inferred-type-from-private-schema',
>>>>>>> replace
```

- [ ] **Step 2: Run them and watch them fail**

```bash
npx vitest run __tests__/import-path-rules-wiring.test.ts __tests__/index.test.ts __tests__/rule-docs.test.ts __tests__/rule-docs-url.test.ts
```

Expected: `import-path-rules-wiring` fails (the rules are not registered, and the presets don't set
them; the spaced-comment test fails on the markers) and `index.test.ts` fails on the rule list. The two
rule-docs files pass, since nothing new is registered yet.

- [ ] **Step 3: Register the rules**

```ts edit path=src/plugin.ts
<<<<<<< find
import noChildrenProp from './rules/no-children-prop.ts';
=======
import noChildrenProp from './rules/no-children-prop.ts';
import noImportDist from './rules/no-import-dist.ts';
import noImportNodeModulesByPath from './rules/no-import-node-modules-by-path.ts';
>>>>>>> replace
<<<<<<< find
    'no-children-prop': noChildrenProp,
=======
    'no-children-prop': noChildrenProp,
    'no-import-dist': noImportDist,
    'no-import-node-modules-by-path': noImportNodeModulesByPath,
>>>>>>> replace
```

- [ ] **Step 4: Turn them on in `withBase`, and accept the legal comment**

```ts edit path=src/base.ts
<<<<<<< find
        '@stylistic/spaced-comment': [
          'error',
          'always',
          {
            markers: ['/'],
          },
        ],
=======
        '@stylistic/spaced-comment': [
          'error',
          'always',
          {
            // `!` keeps `/*! ... */` legal comments, which esbuild preserves in the bundle.
            markers: ['/', '!'],
          },
        ],
>>>>>>> replace
<<<<<<< find
        'dabay6/no-namespace': 'warn',
=======
        'dabay6/no-import-dist': 'error',
        'dabay6/no-import-node-modules-by-path': 'error',
        'dabay6/no-namespace': 'warn',
>>>>>>> replace
```

- [ ] **Step 5: Write the two docs**

````md path=src/rules/no-import-dist.md
# dabay6/no-import-dist

Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead. Build
output is generated: it may be stale or missing, and importing it ties the file to how the project is
built.

- **Presets:** `base`, `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A specifier is reported when it is exactly `dist`, or when it starts with `.` and has a `dist` path
segment (`./dist`, `../dist/x`, `./lib/dist`). Every module reference is checked: `import` and
`export ... from` declarations, `import()`, `require()`, TypeScript's `import x = require('...')`, and
the type-only forms (`import type`, `export type ... from` and `import('...')` types). A template
literal counts when it has no expressions; a specifier built at run time is not checked.

A package path such as `pkg/dist/style.css` is allowed: it names a file a dependency publishes.
Absolute (`/abs/dist/x`) and alias (`@/dist/x`) specifiers are not reported either, since an alias may
point anywhere.

The rule applies to every JavaScript and TypeScript file the preset lints, not only files under `src`,
and it stays on in test files. It has no autofix and no suggestion, because the right replacement, the
source path, can't be known from the specifier.

👎 Incorrect:

```ts
import { x } from '../dist/x';
import type { T } from './dist/types';
export * from './lib/dist';
const lazy = await import('../dist/lazy');
const cjs = require('./dist/index.cjs');
```

👍 Correct:

```ts
import { x } from '../src/x';
import 'pkg/dist/style.css';
import { y } from './distance';
const lazy = await import(`./dist/${name}`);
```

## Options

This rule has no options.

## Turning it off

A project with a legitimate case, such as a smoke test of its own build, turns the rule off for that
file. With a factory, pass `overrides`:

```ts
withTypescript({ overrides: { 'dabay6/no-import-dist': 'off' } });
```

With a preset, append a block:

```ts
export default [
  ...dabay6.configs.typescript,
  { files: ['scripts/smoke-test.mjs'], rules: { 'dabay6/no-import-dist': 'off' } },
];
```

## History

New in v8. Ported from the `no-import-dist` rule of
[eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT). This version also checks
re-exports, `import()`, `require()`, TypeScript's `import x = require('...')` and `import('...')` types,
where the original checks only `import` declarations.
````

````md path=src/rules/no-import-node-modules-by-path.md
# dabay6/no-import-node-modules-by-path

Do not import a package by a path through `node_modules`; import it by its package name. A path such as
`../../node_modules/pkg/x` depends on where the package manager put the package, and skips the package's
own `exports` map.

- **Presets:** `base`, `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A specifier is reported when it contains `/node_modules/`, whether it is relative or absolute. Every
module reference is checked: `import` and `export ... from` declarations, `import()`, `require()`,
TypeScript's `import x = require('...')`, and the type-only forms (`import type`,
`export type ... from` and `import('...')` types). A template literal counts when it has no
expressions; a specifier built at run time is not checked.

The presets also turn on `import-x/no-relative-packages`, which catches a relative import into another
package of the same workspace. This rule catches any path through `node_modules`, absolute paths
included.

The rule applies to every JavaScript and TypeScript file the preset lints, not only files under `src`,
and it stays on in test files. It has no autofix and no suggestion, because the package name and the
path inside it can't be known for certain from the specifier.

👎 Incorrect:

```ts
import { x } from '../../node_modules/pkg/dist/x.js';
import type { T } from '../node_modules/pkg/types';
const cjs = require('/repo/node_modules/pkg/index.cjs');
```

👍 Correct:

```ts
import { x } from 'pkg';
import type { T } from 'pkg/types';
const cjs = require('pkg');
```

## Options

This rule has no options.

## Turning it off

With a factory, pass `overrides`:

```ts
withTypescript({ overrides: { 'dabay6/no-import-node-modules-by-path': 'off' } });
```

With a preset, append a block:

```ts
export default [
  ...dabay6.configs.typescript,
  { files: ['scripts/patch.mjs'], rules: { 'dabay6/no-import-node-modules-by-path': 'off' } },
];
```

## History

New in v8. Ported from the `no-import-node-modules-by-path` rule of
[eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT). This version also checks
re-exports, `import()`, TypeScript's `import x = require('...')` and `import('...')` types, where the
original checks only `import` declarations and `require()`.
````

- [ ] **Step 6: Add the README rows and the credits line**

```md edit path=README.md
<<<<<<< find
| [`no-children-prop`](src/rules/no-children-prop.md) | `react` | error | Do not pass `children` as a JSX prop; nest children between the tags instead |
=======
| [`no-children-prop`](src/rules/no-children-prop.md) | `react` | error | Do not pass `children` as a JSX prop; nest children between the tags instead |
| [`no-import-dist`](src/rules/no-import-dist.md) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | error | Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead |
| [`no-import-node-modules-by-path`](src/rules/no-import-node-modules-by-path.md) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | error | Do not import a package by a path through `node_modules`; import it by its package name |
>>>>>>> replace
<<<<<<< find
| [`type-file-in-types-folder`](src/rules/type-file-in-types-folder.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.type.ts` file must live under a `types/` folder (any depth) |
=======
| [`type-file-in-types-folder`](src/rules/type-file-in-types-folder.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.type.ts` file must live under a `types/` folder (any depth) |

**Credits.** [`no-import-dist`](src/rules/no-import-dist.md) and
[`no-import-node-modules-by-path`](src/rules/no-import-node-modules-by-path.md) are derived from the rules
of the same names in [eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT, Copyright
(c) 2021-PRESENT Anthony Fu). No other rule, doc or feature in this package is derived from it.
>>>>>>> replace
```

- [ ] **Step 7: Make `check:dist` assert the legal comments**

```js edit path=scripts/check-dist.mjs
<<<<<<< find
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
=======
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
>>>>>>> replace
<<<<<<< find
assert.equal(isolatedHasConfigs, 'false', 'importing only /plugin must not load the presets');
=======
assert.equal(isolatedHasConfigs, 'false', 'importing only /plugin must not load the presets');

/** Where tsup writes the built package. */
const DIST_DIR = fileURLToPath(new URL('../dist', import.meta.url));

/** Every file in `dist` as one text, so a legal comment is found whichever chunk esbuild put it in. */
const distText = readdirSync(DIST_DIR, { recursive: true })
  .map((file) => {
    return join(DIST_DIR, String(file));
  })
  .filter((file) => {
    return statSync(file).isFile();
  })
  .map((file) => {
    return readFileSync(file, 'utf8');
  })
  .join('\n');

/** The rules ported from eslint-plugin-antfu, each under its own legal comment (IMP-5). */
const PORTED_RULES = ['no-import-dist', 'no-import-node-modules-by-path'];

/** The copyright line each legal comment carries. */
const ANTFU_COPYRIGHT = 'Copyright (c) 2021-PRESENT Anthony Fu';

for (const rule of PORTED_RULES) {
  assert.ok(
    distText.includes(`dabay6/${rule} is ported from the ${rule} rule of eslint-plugin-antfu`),
    `dist must keep the legal comment of ${rule}`
  );
}

assert.ok(
  distText.split(ANTFU_COPYRIGHT).length - 1 >= PORTED_RULES.length,
  'dist must keep the eslint-plugin-antfu copyright line in each legal comment'
);
>>>>>>> replace
```

- [ ] **Step 8: Run the tests and watch them pass**

```bash
npx vitest run __tests__/import-path-rules-wiring.test.ts __tests__/index.test.ts __tests__/rule-docs.test.ts __tests__/rule-docs-url.test.ts
```

Expected: all four files pass.

- [ ] **Step 9: Run every check STK-3 names**

```bash
npm run typecheck && npm test && npm run build && npm run typecheck:dist && npm run lint && npm run check:dist
```

Expected: each exits 0, and `check:dist` prints `dist check passed`. `npm run lint` lints the repository
with the new rules for the first time; it reports nothing, because the one file that imports `./dist`,
`eslint.config.mjs`, is in the global ignores.

- [ ] **Step 10: Commit, with the migration note**

```bash
git add src/plugin.ts src/base.ts scripts/check-dist.mjs README.md src/rules/no-import-dist.md src/rules/no-import-node-modules-by-path.md __tests__/import-path-rules-wiring.test.ts __tests__/index.test.ts
git commit -F - <<'EOF'
feat!: turn on the import-path rules in every preset

* Register no-import-dist and no-import-node-modules-by-path, with
  a doc each, and credit eslint-plugin-antfu for both
* Let spaced-comment accept the /*! legal comments they carry

BREAKING CHANGE: every withBase preset (base, typescript, react, ink,
preact and vue) now turns on two rules at error, in every JavaScript
and TypeScript file it lints, test files included.

* dabay6/no-import-dist reports an import, re-export, import(),
  require() or import-equals of a local dist folder ("./dist",
  "../dist/x"). It does not autofix: import the source instead.
* dabay6/no-import-node-modules-by-path reports a specifier that
  contains "/node_modules/". It does not autofix: import the package
  by its name instead.

To turn either off with a factory, pass overrides:
withTypescript({ overrides: { 'dabay6/no-import-dist': 'off' } }).
With a preset, append a block:
[...dabay6.configs.typescript,
 { rules: { 'dabay6/no-import-dist': 'off' } }].
EOF
git log -1 --pretty=%B | npx commitlint
```

Expected: the commit hooks pass, the commit is made, and commitlint prints no problems.

- [ ] **Step 11: Push and open the pull request**

```bash
git push -u origin feat/import-path-rules
```

Expected: the branch is pushed. Then open the pull request against `feat/antfu-rules-and-rule-docs`
the way the project does (the pre-PR review, then `hsp-dev-os gh pr create ... --yes`), with the
plan's amendments and rulings in its body. It merges after pull request 1 and its release pull request.
