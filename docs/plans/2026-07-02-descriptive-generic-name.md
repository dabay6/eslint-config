# descriptive-generic-name Rule Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a custom ESLint rule `descriptive-generic-name` that flags non-descriptive type-parameter names and offers opt-in rename suggestions, wired into `withTypescript` at `error`.

**Architecture:** A single `Rule.RuleModule` in `src/rules/descriptive-generic-name.ts` visits `TSTypeParameter` nodes, compares each name against a configurable `pattern` (with an `allow` escape hatch), and — when scope resolution succeeds — attaches a suggestion that renames the declaration and all in-scope references. Registered in `src/plugin.ts` and enabled in `src/typescript.ts`.

**Tech Stack:** TypeScript, ESLint flat config, `@typescript-eslint/parser`, `eslint` `RuleTester`, Vitest, tsup.

## Global Constraints

- Rule file follows the existing `src/rules/*.ts` pattern: `import type { Rule } from 'eslint'`, `const rule: Rule.RuleModule = {...}`, `export default rule`.
- `meta.schema` must set `additionalProperties: false`.
- Default `pattern`: `^T[A-Z][A-Za-z]+$`. Default `allow`: `[]`.
- Wired at `error`, applied everywhere — NOT added to the `dabay6/tests` off-block.
- Tests use `@typescript-eslint/parser` and the RuleTester Vitest shim already used by sibling tests.
- Verify commands (run from repo root): `npm test`, `npm run build`, `npm run typecheck`, `npm run lint`.
- Commit messages are conventional-commit (release-please): `feat(rules): …`, `test(rules): …`, etc.

---

### Task 1: Rule detection (pattern + allow), report-only

**Files:**
- Create: `src/rules/descriptive-generic-name.ts`
- Test: `__tests__/descriptive-generic-name.test.ts`

**Interfaces:**
- Consumes: nothing (leaf module).
- Produces: `export default rule` — a `Rule.RuleModule` with `messages.nonDescriptiveGeneric`, `messages.renameGeneric`, options `{ pattern?: string; allow?: string[] }`, `meta.type: 'suggestion'`, `meta.hasSuggestions: true`. Visitor key `TSTypeParameter`.

- [ ] **Step 1: Write the failing test** (`__tests__/descriptive-generic-name.test.ts`)

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/descriptive-generic-name.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('descriptive-generic-name', rule, {
  invalid: [
    { code: 'function f<T>() {}', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
    { code: 'class C<K> {}', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
    { code: 'type X<Foo> = Foo;', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
    { code: 'interface I<V> { value: V }', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
  ],
  valid: [
    { code: 'function f<TData>() {}' },
    { code: 'type Box<TValue> = TValue[];' },
    { code: 'class C<TContext> {}' },
    { code: 'function f<T>() {}', options: [{ allow: ['T'] }] },
    { code: 'function f<Data>() {}', options: [{ pattern: '^[A-Z][A-Za-z]+$' }] },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- descriptive-generic-name`
Expected: FAIL — cannot find module `@/rules/descriptive-generic-name.ts`.

- [ ] **Step 3: Write minimal implementation** (`src/rules/descriptive-generic-name.ts`)

```ts
import type { Rule } from 'eslint';

/** Shape of the first schema option for this rule. */
type RuleOption = { allow?: string[]; pattern?: string };

/** Minimal shape of a TSTypeParameter node at rule runtime. */
type TypeParamNode = { name?: { name?: string } };

const DEFAULT_PATTERN = '^T[A-Z][A-Za-z]+$';

/**
 * Type-parameter names must be descriptive PascalCase (conventionally
 * `T`-prefixed, e.g. `TData`, `TContext`) rather than bare single letters.
 * Descriptive generics naturally satisfy `id-length` (min 2), so no
 * generics-aware id-length variant is needed. Projects may exempt specific
 * names via `allow` or relax the shape via `pattern`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const option = context.options[0] as RuleOption | undefined;
    const allow = new Set<string>(option?.allow ?? []);
    const pattern = new RegExp(option?.pattern ?? DEFAULT_PATTERN);

    return {
      TSTypeParameter(node: Rule.Node) {
        const name = (node as unknown as TypeParamNode).name?.name;

        if (typeof name !== 'string' || allow.has(name) || pattern.test(name)) {
          return;
        }
        context.report({ data: { name }, messageId: 'nonDescriptiveGeneric', node });
      },
    };
  },
  meta: {
    docs: {
      description:
        'Type parameter names must be descriptive (T-prefixed PascalCase), not single letters',
    },
    hasSuggestions: true,
    messages: {
      nonDescriptiveGeneric:
        "Type parameter `{{name}}` must be a descriptive PascalCase name (conventionally" +
        ' T-prefixed, e.g. TData, TContext); rename it, or add it to this rule's allow option.',
      renameGeneric: 'Rename `{{name}}` to `{{suggested}}`.',
    },
    schema: [
      {
        additionalProperties: false,
        properties: {
          allow: { items: { type: 'string' }, type: 'array' },
          pattern: { type: 'string' },
        },
        type: 'object',
      },
    ],
    type: 'suggestion',
  },
};

export default rule;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- descriptive-generic-name`
Expected: PASS (all invalid + valid cases).

- [ ] **Step 5: Commit**

```bash
git add src/rules/descriptive-generic-name.ts __tests__/descriptive-generic-name.test.ts
git commit -m "feat(rules): add descriptive-generic-name detection"
```

---

### Task 2: Rename suggestions (declaration + in-scope references)

**Files:**
- Modify: `src/rules/descriptive-generic-name.ts`
- Test: `__tests__/descriptive-generic-name.test.ts` (add suggestion cases)

**Interfaces:**
- Consumes: the `rule` from Task 1.
- Produces: reports now include `suggest: [{ messageId: 'renameGeneric', data, fix }]` when scope resolution succeeds; otherwise report-only (no `suggest`).

- [ ] **Step 1: Write the failing test** (append to the `invalid` array; keep existing cases)

```ts
    {
      code: 'function f<T>(x: T): T { return x; }',
      errors: [
        {
          messageId: 'nonDescriptiveGeneric',
          suggestions: [
            {
              messageId: 'renameGeneric',
              output: 'function f<TData>(x: TData): TData { return x; }',
            },
          ],
        },
      ],
    },
    {
      code: 'class Box<V> { value!: V; }',
      errors: [
        {
          messageId: 'nonDescriptiveGeneric',
          suggestions: [
            { messageId: 'renameGeneric', output: 'class Box<TValue> { value!: TValue; }' },
          ],
        },
      ],
    },
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- descriptive-generic-name`
Expected: FAIL — reported error has no `suggestions` / output mismatch.

- [ ] **Step 3: Write minimal implementation** — add helpers and a `suggest` array to the report.

Add near the top of the file (after `DEFAULT_PATTERN`):

```ts
/** Conventional descriptive names for common single-letter generics. */
const CONVENTIONAL: Record<string, string> = {
  E: 'TError',
  K: 'TKey',
  P: 'TProps',
  R: 'TResult',
  S: 'TState',
  T: 'TData',
  V: 'TValue',
};

const toPascalCase = (name: string) => `${name.charAt(0).toUpperCase()}${name.slice(1)}`;

/** Best-effort descriptive rename target for a flagged type-parameter name. */
const suggestName = (name: string): string => {
  if (name in CONVENTIONAL) {
    return CONVENTIONAL[name];
  }
  return name.startsWith('T') ? toPascalCase(name) : `T${toPascalCase(name)}`;
};
```

Replace the `context.report({ ... })` call with scope-aware suggestion logic:

```ts
        const suggested = suggestName(name);
        const sourceCode = context.sourceCode;

        // Collect the declaration + every in-scope reference so the rename is
        // safe. A fix that renamed only the declaration would break compilation,
        // so withhold the suggestion when the variable can't be resolved.
        let scope = sourceCode.getScope(node);
        let variable;

        while (scope && !variable) {
          variable = scope.variables.find((v) => {
            return v.name === name;
          });
          scope = scope.upper;
        }

        const ranges = variable
          ? [
              ...variable.identifiers.map((id) => {
                return id.range;
              }),
              ...variable.references.map((ref) => {
                return ref.identifier.range;
              }),
            ]
          : [];

        context.report({
          data: { name },
          messageId: 'nonDescriptiveGeneric',
          node,
          ...(ranges.length > 0
            ? {
                suggest: [
                  {
                    data: { name, suggested },
                    fix(fixer) {
                      return ranges.map((range) => {
                        return fixer.replaceTextRange(range, suggested);
                      });
                    },
                    messageId: 'renameGeneric',
                  },
                ],
              }
            : {}),
        });
```

Note: `variable` is typed via inference from `Scope.Scope['variables']`; if the `noImplicitAny`/strict config complains, annotate `let variable: (typeof scope.variables)[number] | undefined;` before the loop.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- descriptive-generic-name`
Expected: PASS — suggestion `output` matches the renamed declaration + references.

- [ ] **Step 5: Commit**

```bash
git add src/rules/descriptive-generic-name.ts __tests__/descriptive-generic-name.test.ts
git commit -m "feat(rules): add rename suggestions to descriptive-generic-name"
```

---

### Task 3: Register in plugin and wire into withTypescript at error

**Files:**
- Modify: `src/plugin.ts` (import + `rules` entry)
- Modify: `src/typescript.ts` (add `'dabay6/descriptive-generic-name': 'error'` to the `dabay6/typescript` rules block)
- Modify: `__tests__/typescript.test.ts` (assert the rule is wired at error)

**Interfaces:**
- Consumes: `export default rule` from `src/rules/descriptive-generic-name.ts`.
- Produces: `dabay6Plugin.rules['descriptive-generic-name']`; `withTypescript()` config array contains a block with `rules['dabay6/descriptive-generic-name'] === 'error'`.

- [ ] **Step 1: Write the failing test** — add to `__tests__/typescript.test.ts`, inside the existing describe, near the other `dabay6/*` wiring assertions (the block found via `cfg.find((c) => c.rules?.['dabay6/no-type-suffix-in-name'] === 'error')`).

```ts
  test('wires descriptive-generic-name at error', () => {
    const cfg = withTypescript({ tsconfigRootDir });
    const block = cfg.find((c) => {
      return c.rules?.['dabay6/descriptive-generic-name'] === 'error';
    });

    expect(block).toBeDefined();
  });
```

If `tsconfigRootDir` is not already in scope in this test file, reuse the same value the sibling tests pass to `withTypescript` (check the top of the file; the existing wiring tests already call `withTypescript(...)` — match their argument exactly).

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- typescript`
Expected: FAIL — `block` is `undefined` (rule not yet wired).

- [ ] **Step 3: Write minimal implementation**

In `src/plugin.ts`, add the import (alphabetical among the rule imports):

```ts
import descriptiveGenericName from './rules/descriptive-generic-name.ts';
```

and the `rules` entry (alphabetical):

```ts
    'descriptive-generic-name': descriptiveGenericName,
```

In `src/typescript.ts`, add to the `// dabay6 custom rules` group in the `dabay6/typescript` block's `rules` (alphabetical):

```ts
        'dabay6/descriptive-generic-name': 'error',
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- typescript`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/plugin.ts src/typescript.ts __tests__/typescript.test.ts
git commit -m "feat(config): wire descriptive-generic-name into withTypescript at error"
```

---

### Task 4: Full gate + README/docs

**Files:**
- Modify: `README.md` (document the new rule + its options, alongside the other custom rules)
- Modify: `docs/specs/2026-07-01-descriptive-generic-name-design.md` (flip `Status:` to `implemented`)

**Interfaces:**
- Consumes: everything from Tasks 1–3.
- Produces: green full gate; documented rule.

- [ ] **Step 1: Run the full gate**

Run: `npm run build && npm run typecheck && npm test && npm run lint`
Expected: all green. The dogfood `eslint .` step must not report new `dabay6/descriptive-generic-name` violations (verified: repo `src` declares no single-letter generics).

If lint reports a violation in the repo's own source, rename that generic to a descriptive name (do not add an `allow`/disable in this package's own config).

- [ ] **Step 2: Document the rule in README**

Locate the section of `README.md` listing the custom rules (search for `no-type-suffix-in-name`). Add an entry for `descriptive-generic-name` matching the surrounding style, e.g.:

```markdown
- **`dabay6/descriptive-generic-name`** — type-parameter names must be descriptive
  PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare
  single letters. Options: `pattern` (default `^T[A-Z][A-Za-z]+$`) and `allow`
  (exact names to exempt). Offers an opt-in rename suggestion.
```

Match whatever list/heading structure already exists — do not invent a new section if the rules are documented in a table; add a table row instead.

- [ ] **Step 3: Flip the spec status**

In `docs/specs/2026-07-01-descriptive-generic-name-design.md`, change `- **Status:** approved (pre-implementation)` to `- **Status:** implemented`.

- [ ] **Step 4: Re-run the gate after doc edits**

Run: `npm run lint`
Expected: PASS (README/markdown and spec edits do not affect lint, but confirm).

- [ ] **Step 5: Commit**

```bash
git add README.md docs/specs/2026-07-01-descriptive-generic-name-design.md
git commit -m "docs(rules): document descriptive-generic-name and mark spec implemented"
```

---

## Self-Review

**Spec coverage:**
- Rule contract (node, options, message, meta.type) → Task 1. ✓
- `pattern` default + `allow` → Task 1 (valid cases cover both). ✓
- Suggestions (conventional map + fallback, reference renaming, withhold-when-unresolved) → Task 2. ✓
- Wiring at error, everywhere (not in tests off-block) → Task 3. ✓
- Tests (valid/invalid/suggestion output) → Tasks 1–2. ✓
- Full gate + docs → Task 4. ✓
- Out-of-scope items (no id-length variant, no autofix) → respected (suggestions only, no `fixable` set). ✓

**Placeholder scan:** No TBD/TODO; every code step shows complete code. The two "match the existing style" notes (README table, test's `tsconfigRootDir` arg) point at concrete existing anchors rather than leaving content vague. ✓

**Type consistency:** `messageId` values (`nonDescriptiveGeneric`, `renameGeneric`), option keys (`pattern`, `allow`), rule key (`descriptive-generic-name` / `dabay6/descriptive-generic-name`), and helper names (`suggestName`, `CONVENTIONAL`, `toPascalCase`) are consistent across Tasks 1–4. ✓
