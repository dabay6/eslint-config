# Config-tuning batch (#44 + #31) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship two non-breaking config improvements to `@dabay6/eslint-config` as v4.1.0: a custom `dabay6/no-namespace` that exempts type-only namespace imports (#44), and secondary tsconfig `project` overrides for file subsets (#31).

**Architecture:** #44 adds one custom `Rule.RuleModule` (`src/rules/no-namespace.ts`) registered in `src/plugin.ts` and wired into `src/base.ts` (replacing the stock `import-x/no-namespace`). #31 extends `WithTypescriptOptions` and emits extra flat-config blocks in `withTypescript` that override `languageOptions.parserOptions.project` for a file subset. Both are additive/non-breaking.

**Tech Stack:** ESLint 10 flat config, `typescript-eslint` 8.62, `@typescript-eslint/parser`, Vitest 4 `RuleTester`, tsup build, Biome + ESLint self-lint gate.

## Global Constraints

- **Version:** ships as **v4.1.0** (minor). Neither change is breaking. Commits: `feat(rules):` for #44, `feat(config):` for #31, `docs(config):` for docs. Current version is 4.0.0.
- **Custom-rule convention:** default-export a `Rule.RuleModule`; `meta.type: 'suggestion'` for stylistic rules; `meta.schema: []` (no options); access AST nodes via `as unknown as <ShapeType>` casts.
- **Shared AST shapes live in `src/rules/types/`** — a rule module must NOT declare a top-level `type`/`interface` inline (the repo's own `dabay6/no-type-outside-type-file` rule flags it during self-lint). Any helper shape goes in `src/rules/types/<name>.type.ts` and is imported.
- **Rule-file imports use RELATIVE `./` paths** with explicit `.ts` extensions (repo convention — e.g. `import type { X } from './types/x.type.ts';`, `import { forEachSchemaExport } from './schema-exports.ts';`).
- **Alphabetical ordering** is enforced (perfectionist) on the `src/plugin.ts` rules map, import blocks, and config `rules`/`plugins` objects. Place new entries in sorted position; run `npm run lint:fix` to settle ordering and verify with `npm run lint`.
- **Commitlint** (husky hook): header ≤72 chars; body lines ≤100 chars; blank line before the `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` trailer. If a commit is rejected, wrap and retry via `git commit -F <file>`; if cspell flags a word, reword. Never `--no-verify`. If `.git/index.lock` blocks a commit, confirm no git process is running before removing it.
- **Gate:** `npm run typecheck && npm run test && npm run build && npm run lint` must pass. `build` precedes `lint` (self-lint consumes built `dist/`); `warn`-level rules do not fail `lint`.

---

## File Structure

**New:**
- `src/rules/no-namespace.ts` — the custom rule (#44)
- `src/rules/types/import-decl-shape.type.ts` — shared shape for the rule (#44)
- `__tests__/no-namespace.test.ts` — rule unit test (#44)

**Modified:**
- `src/plugin.ts` — register `no-namespace` (#44)
- `src/base.ts` — register `dabay6` plugin, swap `import-x/no-namespace` → `dabay6/no-namespace` (#44)
- `__tests__/base.test.ts` — update the no-namespace assertion (#44)
- `src/types/with-typescript-options.type.ts` — add `testFiles.project` + `projectOverrides` (#31)
- `src/typescript.ts` — emit project-override blocks (#31)
- `__tests__/typescript-preset.test.ts` — assert the override blocks (#31)
- `README.md` + `docs/migrations/2026-07-09-v4.1-config-tuning.md` — docs (Task 3)

---

## Task 1: custom `dabay6/no-namespace` (#44)

**Files:**
- Create: `src/rules/no-namespace.ts`, `src/rules/types/import-decl-shape.type.ts`, `__tests__/no-namespace.test.ts`
- Modify: `src/plugin.ts`, `src/base.ts`, `__tests__/base.test.ts`

**Interfaces:**
- Produces: rule id `dabay6/no-namespace`, message id `noNamespace`. Wired at `'warn'` in the `enterprise/base` block, replacing `import-x/no-namespace`.

- [ ] **Step 1: Write the failing rule test**

Create `__tests__/no-namespace.test.ts`:

```ts
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-namespace.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-namespace', rule, {
  invalid: [
    { code: "import * as X from 'x';", errors: [{ messageId: 'noNamespace' }], filename: 'a.ts' },
    { code: "import Y, * as Z from 'y';", errors: [{ messageId: 'noNamespace' }], filename: 'a.ts' },
  ],
  valid: [
    // Type-only namespace import is exempt (erased at compile time).
    { code: "import type * as X from 'x';", filename: 'a.ts' },
    // Named / default imports are unaffected.
    { code: "import { a } from 'x';", filename: 'a.ts' },
    { code: "import D from 'x';", filename: 'a.ts' },
    { code: "import type { T } from 'x';", filename: 'a.ts' },
  ],
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/no-namespace.test.ts`
Expected: FAIL — cannot resolve `@/rules/no-namespace.ts`.

- [ ] **Step 3: Create the shared shape type**

Create `src/rules/types/import-decl-shape.type.ts`:

```ts
/** Minimal shape of an `ImportDeclaration`'s import kind at rule runtime. */
export type ImportDeclShape = { importKind?: string };
```

- [ ] **Step 4: Write the rule**

Create `src/rules/no-namespace.ts`:

```ts
import type { Rule } from 'eslint';

import type { ImportDeclShape } from './types/import-decl-shape.type.ts';

/**
 * Forbid namespace (`import * as X`) imports, EXCEPT type-only namespace
 * imports (`import type * as X`). A type-only namespace import is erased at
 * compile time — there is no runtime namespace object — so the rationale for
 * `no-namespace` does not apply. Replaces the stock `import-x/no-namespace`
 * (which has no type-import exemption) so the sanctioned `typeof import('x')`
 * form, expressed as `import type * as X` under `consistent-type-imports`,
 * does not require an `eslint-disable`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return {
      ImportNamespaceSpecifier(node) {
        const parent = node.parent as unknown as ImportDeclShape;

        if (parent.importKind === 'type') {
          return;
        }
        context.report({ messageId: 'noNamespace', node });
      },
    };
  },
  meta: {
    docs: { description: 'Forbid namespace imports, except type-only namespace imports' },
    messages: {
      noNamespace: 'Unexpected namespace import.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
```

- [ ] **Step 5: Register in the plugin**

In `src/plugin.ts` add the import in alphabetical position (after `import noJsxTernary from './rules/no-jsx-ternary.ts';`, before `import noRelativeParentImport ...`):

```ts
import noNamespace from './rules/no-namespace.ts';
```

And the rules-map entry (between `'no-jsx-ternary'` and `'no-relative-parent-import'`):

```ts
    'no-namespace': noNamespace,
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run __tests__/no-namespace.test.ts`
Expected: PASS (6 cases).

- [ ] **Step 7: Wire into `base.ts`**

In `src/base.ts`:

(a) Add the import (alphabetical among relative imports — after `import { biomeCompat } from './biome-compat.ts';`):

```ts
import { dabay6Plugin } from './plugin.ts';
```

(b) In the `enterprise/base` block's `plugins` map, add `dabay6` in alphabetical position:

```ts
      plugins: {
        '@stylistic': stylistic,
        dabay6: dabay6Plugin,
        unicorn: pluginUnicorn,
      },
```

(c) In that block's `rules`, REMOVE `'import-x/no-namespace': 'warn',` and add, in alphabetical position (the `dabay6/*` key sorts after the `@stylistic/*` group and before the `import-x/*` group):

```ts
        'dabay6/no-namespace': 'warn',
```

Run `npm run lint:fix` to settle any import/object ordering, then confirm no ordering errors remain.

- [ ] **Step 8: Update the base preset test**

In `__tests__/base.test.ts`, replace the existing `'warns on namespace imports (import-x/no-namespace)'` test (currently asserting `block!.rules!['import-x/no-namespace']` is `'warn'`) with:

```ts
  test('warns on namespace imports via custom dabay6/no-namespace (stock rule removed)', () => {
    const cfg = withBase();
    const block = cfg.find((c) => { return c.name === 'enterprise/base' });

    expect(block!.rules!['dabay6/no-namespace']).toBe('warn');
    expect(block!.rules!['import-x/no-namespace']).toBeUndefined();
  });
```

- [ ] **Step 9: Run the affected tests**

Run: `npx vitest run __tests__/no-namespace.test.ts __tests__/base.test.ts`
Expected: PASS.

- [ ] **Step 10: Verify self-lint is unaffected**

Run: `npm run build && npx eslint src`
Expected: exit 0, no NEW problems (the package's own source has no value namespace imports; any it had already warned under the stock rule).

- [ ] **Step 11: Commit**

```bash
git add src/rules/no-namespace.ts src/rules/types/import-decl-shape.type.ts __tests__/no-namespace.test.ts src/plugin.ts src/base.ts __tests__/base.test.ts
git commit -F - <<'EOF'
feat(rules): add dabay6/no-namespace exempting type-only imports (#44)

Custom rule forbidding `import * as X` but allowing `import type * as X`
(erased at compile time). Replaces the stock import-x/no-namespace, which
has no type-import exemption, so the vitest `importOriginal<typeof
import('x')>()` idiom no longer needs an eslint-disable. Wired at warn in
the base config.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

---

## Task 2: secondary tsconfig `project` overrides (#31)

**Files:**
- Modify: `src/types/with-typescript-options.type.ts`, `src/typescript.ts`, `__tests__/typescript-preset.test.ts`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces: `withTypescript` accepts `testFiles.project?: string` and `projectOverrides?: { files: string[]; project: string }[]`; emits flat-config blocks named `dabay6/tsproject-tests` and `dabay6/tsproject-override-<i>` carrying `languageOptions.parserOptions.project`.

- [ ] **Step 1: Write the failing preset tests**

In `__tests__/typescript-preset.test.ts`, add a new `describe` block (or append tests inside the existing top-level `describe`). These inspect the config array directly (deterministic — no reliance on `calculateConfigForFile` resolving `parserOptions`):

```ts
import { withTypescript } from '@/typescript.ts';
// (FIXTURES_ROOT / PKG_ROOT already defined at the top of this file)

describe('withTypescript project overrides (#31)', () => {
  test('testFiles.project emits an dabay6/tsproject-tests block over the test globs', () => {
    const cfg = withTypescript({ testFiles: { project: 'tsconfig.spec.json' }, tsconfigRootDir: FIXTURES_ROOT });
    const block = cfg.find((c) => { return c.name === 'dabay6/tsproject-tests' }) as {
      files?: string[];
      languageOptions?: { parserOptions?: { project?: string } };
    };

    expect(block).toBeTruthy();
    expect(block.languageOptions?.parserOptions?.project).toBe('tsconfig.spec.json');
    expect(block.files).toContain('**/*.test.*');
  });

  test('each projectOverrides entry emits an dabay6/tsproject-override-<i> block', () => {
    const cfg = withTypescript({
      projectOverrides: [{ files: ['vite-plugins/**/*.ts'], project: 'tsconfig.node.json' }],
      tsconfigRootDir: FIXTURES_ROOT,
    });
    const block = cfg.find((c) => { return c.name === 'dabay6/tsproject-override-0' }) as {
      files?: string[];
      languageOptions?: { parserOptions?: { project?: string } };
    };

    expect(block).toBeTruthy();
    expect(block.files).toEqual(['vite-plugins/**/*.ts']);
    expect(block.languageOptions?.parserOptions?.project).toBe('tsconfig.node.json');
  });

  test('override blocks come after the dabay6/tests block and before dabay6/overrides', () => {
    const cfg = withTypescript({
      overrides: { 'id-length': 'off' },
      projectOverrides: [{ files: ['x/**/*.ts'], project: 'tsconfig.x.json' }],
      testFiles: { project: 'tsconfig.spec.json' },
      tsconfigRootDir: FIXTURES_ROOT,
    });
    const idx = (name: string) => { return cfg.findIndex((c) => { return c.name === name }) };

    expect(idx('dabay6/tests')).toBeLessThan(idx('dabay6/tsproject-tests'));
    expect(idx('dabay6/tsproject-tests')).toBeLessThan(idx('dabay6/tsproject-override-0'));
    expect(idx('dabay6/tsproject-override-0')).toBeLessThan(idx('dabay6/overrides'));
  });

  test('no override blocks when neither option is passed', () => {
    const cfg = withTypescript({ tsconfigRootDir: FIXTURES_ROOT });

    expect(cfg.some((c) => { return c.name === 'dabay6/tsproject-tests' })).toBe(false);
    expect(cfg.some((c) => { return String(c.name).startsWith('dabay6/tsproject-override') })).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run __tests__/typescript-preset.test.ts`
Expected: FAIL — the `dabay6/tsproject-*` blocks don't exist yet.

- [ ] **Step 3: Extend the options type**

In `src/types/with-typescript-options.type.ts`, add `project?: string` to the `testFiles` object and add a `projectOverrides` property. Result (replace the `testFiles` line and add `projectOverrides`):

```ts
  /**
   * Extend the shared test-file config block (`dabay6/tests`): `globs` are extra
   * test-file patterns appended to the defaults (see `TEST_GLOBS`: files under
   * a `__tests__` directory, `*.test.*`, and `*.e2e.*`); `off` is extra rule
   * names set to `'off'` in test files; `project` scopes a secondary
   * `parserOptions.project` (relative to `tsconfigRootDir`) to the test files.
   */
  testFiles?: { globs?: string[]; off?: string[]; project?: string };
  /**
   * Scope a secondary `parserOptions.project` to arbitrary file subsets — e.g.
   * `[{ files: ['vite-plugins/**\/*.ts'], project: 'tsconfig.node.json' }]`.
   * Each entry's `project` is resolved relative to `tsconfigRootDir`. Emitted
   * after the test-file project block, so an explicit override wins.
   */
  projectOverrides?: { files: string[]; project: string }[];
```

> Note: write the glob in the JSDoc without the backslash — `vite-plugins/**/*.ts`. The backslash above only escapes the block-comment terminator in this plan; use a literal `/` in the actual file (JSDoc `*/` mid-comment would need care, so phrase the example to avoid a literal `*/`, e.g. wrap the glob in backticks and keep it on one line).

- [ ] **Step 4: Wire the override blocks in `withTypescript`**

In `src/typescript.ts`:

(a) Add `projectOverrides = []` to the destructured options parameter (alphabetical — after `overrides,`):

```ts
export const withTypescript = ({
  formatter,
  idLength,
  internalPatterns = [],
  namedGroups = [],
  overrides,
  projectOverrides = [],
  testFiles,
  tsconfigRootDir = process.cwd(),
  unsafe = true,
}: WithTypescriptOptions = {}) => {
```

(b) After `testFileGlobs`/`testFileOff` are computed (near the top of the function body), build the override blocks:

```ts
  // Secondary tsconfig project scoped to the test files, when requested.
  const tsProjectTests =
    testFiles?.project == null
      ? []
      : [
          {
            files: testFileGlobs,
            languageOptions: { parserOptions: { project: testFiles.project, tsconfigRootDir } },
            name: 'dabay6/tsproject-tests',
          },
        ];

  // Secondary tsconfig project scoped to arbitrary file subsets. Emitted after
  // the test-file block so an explicit override wins for a file matching both.
  const tsProjectOverrides = projectOverrides.map((override, index) => {
    return {
      files: override.files,
      languageOptions: { parserOptions: { project: override.project, tsconfigRootDir } },
      name: `dabay6/tsproject-override-${index}`,
    };
  });
```

(c) In the `tsEslint.config(...)` return, spread the two arrays immediately AFTER the `dabay6/tests` block and BEFORE the `noUnsafeOff` spread:

```ts
    {
      files: testFileGlobs,
      name: 'dabay6/tests',
      rules: {
        // … unchanged …
      },
    },
    ...tsProjectTests,
    ...tsProjectOverrides,
    // Turn the no-unsafe-* family off when opted out. …
    ...(unsafe ? [] : noUnsafeOff),
    …
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run __tests__/typescript-preset.test.ts`
Expected: PASS (existing + 4 new cases).

- [ ] **Step 6: Typecheck**

Run: `npm run typecheck`
Expected: clean. (If the flat-config block type rejects the `languageOptions.parserOptions` shape, mirror how the main `dabay6/typescript` block types its `parserOptions` — the same `tsEslint.config(...)` call already accepts that shape.)

- [ ] **Step 7: Commit**

```bash
git add src/types/with-typescript-options.type.ts src/typescript.ts __tests__/typescript-preset.test.ts
git commit -F - <<'EOF'
feat(config): add per-file-subset secondary tsconfig project overrides (#31)

withTypescript now accepts testFiles.project (a secondary parserOptions
.project scoped to the test globs) and projectOverrides (arbitrary
{ files, project } subsets). Emitted as extra flat-config blocks after
dabay6/tests; project paths resolve relative to tsconfigRootDir. Unblocks the
the consumer monorepo vite-plugins → tsconfig.node.json and packages/types tests →
tsconfig.spec.json cases.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

---

## Task 3: docs, full gate, release prep

**Files:**
- Modify: `README.md`
- Create: `docs/migrations/2026-07-09-v4.1-config-tuning.md`

- [ ] **Step 1: Run the full gate**

Run: `npm run typecheck && npm run test && npm run build && npm run lint`
Expected: all green (`build` before `lint`). If a self-lint error surfaces from the changes, fix it (do not weaken a rule) and re-run.

- [ ] **Step 2: Update the README**

In `README.md`:
- Add `dabay6/no-namespace` to the custom-rules list/table (match the existing alphabetical format): "Forbid namespace imports (`import * as X`), except type-only `import type * as X`."
- Note that it replaces the stock `import-x/no-namespace` (if the README names that rule anywhere, update it).
- In the `withTypescript` options documentation, document `testFiles.project` and `projectOverrides` with the `{ files, project }` shape and the tsconfigRootDir-relative resolution.

- [ ] **Step 3: Write the migration note**

Create `docs/migrations/2026-07-09-v4.1-config-tuning.md` (match the format of the existing note under `docs/migrations/` if present). Document: the v4.1.0 minor bump; #44 (the `import-x/no-namespace` → `dabay6/no-namespace` swap and the new type-only exemption — consumers can drop `eslint-disable import-x/no-namespace` on `import type * as X`); #31 (`testFiles.project` + `projectOverrides` usage examples covering the vite-plugins and test-file cases). Reference issues #44 and #31.

- [ ] **Step 4: Re-run the full gate**

Run: `npm run typecheck && npm run test && npm run build && npm run lint`
Expected: all green.

- [ ] **Step 5: Commit docs**

```bash
git add README.md docs/migrations/2026-07-09-v4.1-config-tuning.md
git commit -F - <<'EOF'
docs(config): document dabay6/no-namespace and tsconfig project overrides (#44, #31)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

> **Do NOT push or open a PR in this task** — the controller handles the final whole-branch review and branch finishing separately.

---

## Self-Review

**1. Spec coverage:**
- #44 custom rule + type-only exemption → Task 1 ✓ (rule, shared shape type, plugin registration, base wiring, base-test update).
- #44 lands in `base.ts` at `warn`, replacing stock rule → Task 1 Steps 7–8 ✓.
- #31 `testFiles.project` + `projectOverrides` → Task 2 ✓ (type extension, block emission, ordering: tests-project before overrides before `dabay6/overrides`).
- #31 both consumer shapes (vite-plugins non-test subset; test-file project) → Task 2 tests ✓.
- Non-breaking / v4.1.0 / `feat(rules)`+`feat(config)` commits → Global Constraints + task commits ✓.
- README + migration note → Task 3 ✓.
- Full gate → Task 3 ✓.
- Resolves the spec's open items: `importKind === 'type'` discriminator (Task 1 rule); #31 tests inspect the config array directly rather than relying on `calculateConfigForFile` (Task 2 Step 1).

**2. Placeholder scan:** No TBD/TODO/"handle edge cases". Every code step shows complete code. The one JSDoc-glob caveat (Task 2 Step 3 note) is an explicit instruction, not a placeholder. ✓

**3. Type consistency:** `ImportDeclShape` defined in Task 1 Step 3, consumed in Step 4. Rule id `dabay6/no-namespace` / message `noNamespace` consistent across rule, plugin registration, base wiring, and tests. Block names `dabay6/tsproject-tests` / `dabay6/tsproject-override-<i>` consistent between Task 2 wiring (Step 4) and tests (Step 1). Option names `testFiles.project` / `projectOverrides` consistent between the type (Step 3) and the destructure/wiring (Step 4). ✓
