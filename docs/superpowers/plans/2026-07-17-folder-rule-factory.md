# Folder-Rule Factory Implementation Plan (#54)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract a shared `createFolderRule` factory and refactor both `type-file-in-types-folder` and `schema-file-in-schemas-folder` onto it, with byte-identical behavior.

**Architecture:** A single factory function captures the four-to-five values that vary between the two clone rules (extension, folder, messageId, message, description) and returns a fully-formed `Rule.RuleModule`. The two rule files shrink to a factory call while keeping their JSDoc headers. The option shape lives in a `.type.ts` file under `types/` to satisfy the repo's own dogfooded rules.

**Tech Stack:** TypeScript, ESLint `Rule.RuleModule` API, Node `node:path`, Vitest + ESLint `RuleTester`, tsup build.

## Global Constraints

- Behavior, messages, messageIds, and option schema must not change — this is the byte-identical guarantee, enforced by the two existing test files passing **unchanged**.
- The repo dogfoods `dabay6.configs.typescript` on `src/` (`eslint.config.js`): no inline object types (`no-inline-object-type`), object-shaped types live in `src/rules/types/*.type.ts`.
- Commit messages follow Conventional Commits (`type(scope): description`); bodies wrap at ≤100 chars. Commit type for this work: `refactor`.
- Import paths use explicit `.ts` extensions (existing convention, e.g. `./types/export-decl.type.ts`).
- Do not stage or commit the pre-existing unrelated working-tree changes (`.github/copilot-instructions.md`, `.gitignore`, `.fallowrc.json`).
- Work happens on branch `chore/54-folder-rule-factory` (already created, spec already committed).

---

### Task 1: Create the factory and its option type; refactor both rules onto it

Refactoring shipped code guarded by existing tests — the two test files are the failing/passing oracle, so no new tests are written. The task is atomic: the factory has no value until at least one rule consumes it, and both rules must be migrated together to prove the single factory serves both messageIds/folders. A reviewer would not accept "factory added, rules untouched" as a standalone deliverable.

**Files:**
- Create: `src/rules/types/folder-rule-option.type.ts`
- Create: `src/rules/create-folder-rule.ts`
- Modify: `src/rules/type-file-in-types-folder.ts` (replace body, keep JSDoc header)
- Modify: `src/rules/schema-file-in-schemas-folder.ts` (replace body, keep JSDoc header)
- Test (unchanged, used as oracle): `__tests__/type-file-in-types-folder.test.ts`, `__tests__/schema-file-in-schemas-folder.test.ts`

**Interfaces:**
- Produces: `FolderRuleOption` type — `{ extension: string; folder: string; messageId: string; message: string; description: string }`.
- Produces: `createFolderRule(option: FolderRuleOption): Rule.RuleModule` (named export).
- Consumes: nothing from other tasks. `plugin.ts` continues to import the two rule modules by their existing default exports — no registration change.

- [ ] **Step 1: Confirm the existing tests pass BEFORE any change (baseline oracle)**

Run: `npm test`
Expected: PASS, including `type-file-in-types-folder` and `schema-file-in-schemas-folder` suites. This baseline is what the refactor must preserve.

- [ ] **Step 2: Create the option type file**

Create `src/rules/types/folder-rule-option.type.ts`:

```ts
/** Options for the shared folder-placement rule factory (createFolderRule). */
export type FolderRuleOption = {
  description: string;
  extension: string;
  folder: string;
  message: string;
  messageId: string;
};
```

- [ ] **Step 3: Create the factory**

Create `src/rules/create-folder-rule.ts`:

```ts
import type { Rule } from 'eslint';
import path from 'node:path';

import type { FolderRuleOption } from './types/folder-rule-option.type.ts';

/**
 * Builds a rule that requires files ending in `extension` to live under a
 * `folder/` directory at any depth (grouping subfolders allowed). Anchors the
 * search below `context.cwd` so a same-named directory ABOVE the checkout cannot
 * spuriously satisfy the rule. Reports once, on the `Program` node.
 */
export function createFolderRule({
  description,
  extension,
  folder,
  message,
  messageId,
}: FolderRuleOption): Rule.RuleModule {
  return {
    create(context) {
      const filename = context.filename;

      if (!filename.endsWith(extension)) {
        return {};
      }

      const relative = path.relative(context.cwd, filename);
      const segments = relative.split(/[/\\]/).slice(0, -1);
      const inFolder = segments.includes(folder);

      return {
        Program(node) {
          if (!inFolder) {
            context.report({ messageId, node });
          }
        },
      };
    },
    meta: {
      docs: { description },
      messages: { [messageId]: message },
      schema: [],
      type: 'problem',
    },
  };
}
```

- [ ] **Step 4: Refactor `type-file-in-types-folder.ts`**

Replace the entire file contents with (JSDoc header preserved verbatim from the original):

```ts
import { createFolderRule } from './create-folder-rule.ts';

/**
 * A `*.type.ts` file must live under a `types/` directory at any depth, so
 * grouping subfolders (e.g. `types/math/`, `types/literals/`) are allowed.
 * `no-type-outside-type-file` enforces the `.type.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
export default createFolderRule({
  description: 'A .type.ts file must live under a types/ folder',
  extension: '.type.ts',
  folder: 'types',
  message:
    'A `.type.ts` file must live under a `types/` folder (any depth); move it into a `types/` directory.',
  messageId: 'notInTypesFolder',
});
```

- [ ] **Step 5: Refactor `schema-file-in-schemas-folder.ts`**

Replace the entire file contents with (JSDoc header preserved verbatim from the original):

```ts
import { createFolderRule } from './create-folder-rule.ts';

/**
 * A `*.schema.ts` file must live under a `schemas/` directory at any depth, so
 * grouping subfolders (e.g. `schemas/task/`, `core/schemas/`) are allowed.
 * `no-schema-outside-schema-file` enforces the `.schema.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
export default createFolderRule({
  description: 'A .schema.ts file must live under a schemas/ folder',
  extension: '.schema.ts',
  folder: 'schemas',
  message:
    'A `.schema.ts` file must live under a `schemas/` folder (any depth); move it into a `schemas/` directory.',
  messageId: 'notInSchemasFolder',
});
```

- [ ] **Step 6: Run the oracle tests — must pass UNCHANGED**

Run: `npm test`
Expected: PASS. The two folder-placement suites pass with no edits to the test files, proving byte-identical behavior.

- [ ] **Step 7: Typecheck**

Run: `npm run typecheck`
Expected: PASS, no errors. Confirms the `FolderRuleOption` import path and factory return type resolve.

- [ ] **Step 8: Build**

Run: `npm run build`
Expected: tsup completes; `dist/` regenerated. Required before self-lint, since `eslint.config.js` consumes `./dist/index.js`.

- [ ] **Step 9: Self-lint — the dogfood gate**

Run: `npm run lint`
Expected: `biome check` and `eslint .` both clean. Specifically confirms `folder-rule-option.type.ts` satisfies `type-file-in-types-folder` / `no-type-outside-type-file`, and `create-folder-rule.ts` trips no rule (no inline object type — the option is destructured from the named `FolderRuleOption`).

- [ ] **Step 10: Commit**

```bash
git add src/rules/create-folder-rule.ts src/rules/types/folder-rule-option.type.ts src/rules/type-file-in-types-folder.ts src/rules/schema-file-in-schemas-folder.ts docs/superpowers/plans/2026-07-17-folder-rule-factory.md
git commit -m "refactor: extract shared createFolderRule factory (#54)"
```

Body (wrap ≤100 chars):

```
Dedupe the near-identical type-file-in-types-folder and
schema-file-in-schemas-folder rules onto a single createFolderRule
factory parameterised on extension/folder/messageId/message/description.
Behavior is byte-identical; existing rule tests pass unchanged.
```

---

## Self-Review

**Spec coverage:**
- New file `folder-rule-option.type.ts` → Step 2. ✓
- New file `create-folder-rule.ts` factory → Step 3. ✓
- Both rules refactored, JSDoc kept → Steps 4–5. ✓
- No registration change (import by name) → Interfaces block + Step 9 lint. ✓
- Byte-identical behavior via unchanged tests → Steps 1, 6. ✓
- Build/typecheck/lint/test green → Steps 6–9. ✓
- Self-lint of new files → Step 9. ✓

**Placeholder scan:** No TBD/TODO/"handle edge cases"; every code step shows full file contents. ✓

**Type consistency:** `FolderRuleOption` fields (`description`, `extension`, `folder`, `message`, `messageId`) are identical in the type (Step 2), the factory destructure (Step 3), and both call sites (Steps 4–5). `createFolderRule` name consistent throughout. ✓
