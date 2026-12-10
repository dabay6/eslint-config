# dabay6-convention eslint rules (v3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make four dabay6 TypeScript conventions hard rules in `@dabay6/eslint-config` v3 (the reviewer/eslint gap from a consumer project's issue).

**Architecture:** Extend two existing custom rules and add three new ones (a JSDoc pair shares one classifier), register each in `src/plugin.ts`, wire into the `withTypescript` preset (`src/typescript.ts`) at the agreed severities, each with `RuleTester` tests. Ships as a breaking v3.

**Tech Stack:** ESLint flat-config custom rules (`Rule.RuleModule`, `@typescript-eslint/parser` AST), vitest + `RuleTester`, release-please.

## Global Constraints

- **Custom rules only, no new runtime deps** (the JSDoc pair is custom, not `eslint-plugin-jsdoc`).
- Follow the existing rule style: one rule per `src/rules/<name>.ts` (`export default` a `Rule.RuleModule`), a test per `__tests__/<name>.test.ts` (the `RuleTester`-wired-to-vitest pattern already in the repo), fixtures under `__tests__/fixtures`.
- **Severities (verbatim):** `no-inline-object-type` error · `no-type-outside-type-file` error · `dabay6/no-relative-parent-import` error · `dabay6/require-jsdoc-public` error · `dabay6/require-jsdoc-internal` **warn**.
- **Test-file exemptions:** `no-inline-object-type`, `no-type-outside-type-file`, and both JSDoc rules are `off` in the existing tests block in `src/typescript.ts` (`**/__tests__/**`, `**/*.test.*`, `**/*.e2e.*`); `dabay6/no-relative-parent-import` stays **on** in tests.
- **Commits:** this repo runs **husky + commitlint** — `body-max-line-length` is 100, so **wrap commit-message body lines ≤100 chars and commit via `git commit -F <file>`** (a plain `-m` long body is rejected). Conventional Commits; the rule changes are **breaking** → use `feat!:` / a `BREAKING CHANGE:` footer so release-please cuts v3.
- Verify each task with the package gate: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## File Structure

- Modify `src/rules/no-inline-object-type.ts` + `__tests__/no-inline-object-type.test.ts` (Task 1).
- Rename `src/rules/no-exported-type-outside-type-file.ts` → `src/rules/no-type-outside-type-file.ts` (+ its test), extend it, update `src/plugin.ts` + `src/typescript.ts` (Task 2).
- Create `src/rules/no-relative-parent-import.ts` + test (Task 3).
- Create `src/rules/jsdoc-classify.ts` (shared helper), `src/rules/require-jsdoc-public.ts`, `src/rules/require-jsdoc-internal.ts` + tests (Task 4).
- Update `README.md` + `docs/migrations/<n>-v3-dabay6-convention-rules.md` + a preset-severity test (Task 5).

---

### Task 1: Extend `no-inline-object-type` to type annotations

**Files:** Modify `src/rules/no-inline-object-type.ts`; Test `__tests__/no-inline-object-type.test.ts`.

**Interfaces:** Produces the same rule (name/severity unchanged), now also firing when an inline object literal appears in a **type annotation** position.

- [ ] **Step 1: Add failing tests** (append to the `invalid`/`valid` arrays):

```ts
// invalid — annotation positions now flagged:
{ code: 'let parsed: { mcpServers: Record<string, unknown> };', errors: [{ messageId: 'inline' }] },
{ code: 'function f(opts: { a: number }): void {}', errors: [{ messageId: 'inline' }] },
{ code: 'const g = (): { ok: boolean } => ({ ok: true });', errors: [{ messageId: 'inline' }] },
// valid — existing exemptions still hold in annotation position:
{ code: 'let m: Record<string, number>;' },
{ code: 'let a: Array<number>;' },
{ code: 'let p: Partial<Foo>;' },
```

- [ ] **Step 2: Run, verify new cases FAIL.** `npx vitest run __tests__/no-inline-object-type.test.ts`

- [ ] **Step 3: Implement.** In `create()`, the rule currently only reports when the object literal's (wrapper-unwrapped) parent is a `TSAsExpression`/`TSTypeAssertion`/`TSTypeParameterInstantiation`. Add the annotation case: also report when the unwrapped parent is a `TSTypeAnnotation` (covers variable declarators, parameters, and return types — all use `TSTypeAnnotation`). Reuse the existing `WRAPPER_TYPES` look-through and the existing exemption check (Record/Array/Partial references are `TSTypeReference`, not `TSTypeLiteral`, so they're already not matched — confirm they stay valid). Give the annotation report a `data.position` of `'a type annotation'` for the message.

- [ ] **Step 4: Run tests + typecheck.** `npx vitest run __tests__/no-inline-object-type.test.ts && npm run typecheck` — PASS.

- [ ] **Step 5: Commit** (wrapped body via `-F`): `feat(rules)!: flag inline object types in annotations (no-inline-object-type)`.

---

### Task 2: Extend + rename → `no-type-outside-type-file`

**Files:** Rename `src/rules/no-exported-type-outside-type-file.ts` → `src/rules/no-type-outside-type-file.ts`; rename `__tests__/no-exported-type-outside-type-file.test.ts` → `__tests__/no-type-outside-type-file.test.ts`; Modify `src/plugin.ts`, `src/typescript.ts`.

**Interfaces:** Produces rule name `no-type-outside-type-file`; the old name `no-exported-type-outside-type-file` no longer exists.

- [ ] **Step 1: Grep for old-name references** so the rename is complete:
`grep -rn "no-exported-type-outside-type-file" src/ __tests__/ README.md` — update every hit.

- [ ] **Step 2: Add failing tests** for the unexported case (in the renamed test file):

```ts
// invalid — unexported top-level type in a non-.type.ts file:
{ code: 'type Local = { a: number };', filename: 'src/foo.ts', errors: [{ messageId: /* reuse existing */ }] },
{ code: 'interface Local { a: number }', filename: 'src/foo.ts', errors: [{ messageId: /* existing */ }] },
// valid — in a .type.ts file, and the existing exemptions:
{ code: 'type Local = { a: number };', filename: 'src/foo.type.ts' },
{ code: 'type Amb = { a: number };', filename: 'src/foo.d.ts' },
{ code: 'type P = { a: number };', filename: 'src/foo.props.ts' },
```

- [ ] **Step 3: Run, verify the unexported cases FAIL** (today they pass — the rule only checks exported).

- [ ] **Step 4: Implement.** Broaden the detection: currently it reports a top-level `TSTypeAliasDeclaration`/`TSInterfaceDeclaration` only when exported (parent is `ExportNamedDeclaration`, or named in a same-file export specifier). Change it to report **any** top-level type/interface in a non-`.type.ts` file, keeping the `.d.ts`/`.props.ts` filename exemptions. Update the rule's doc-comment + `meta.docs` to describe "any top-level named type" (drop "exported"). Rename the file + its `export default`. Update `src/plugin.ts` (import + `rules` key) and `src/typescript.ts` (the `'dabay6/no-exported-type-outside-type-file': 'error'` line → `'dabay6/no-type-outside-type-file': 'error'`, and the tests-block `off` line).

- [ ] **Step 5: Run tests + typecheck.** PASS.

- [ ] **Step 6: Commit:** `feat(rules)!: flag unexported types + rename to no-type-outside-type-file`.

---

### Task 3: New rule `dabay6/no-relative-parent-import`

**Files:** Create `src/rules/no-relative-parent-import.ts` + `__tests__/no-relative-parent-import.test.ts`; Modify `src/plugin.ts`, `src/typescript.ts`.

**Interfaces:** Produces rule `no-relative-parent-import`; flags static parent imports, exempts dynamic `import()`.

- [ ] **Step 1: Write tests:**

```ts
// invalid — static parent imports:
{ code: "import { x } from '../lib/x.js';", errors: [{ messageId: 'relativeParent' }] },
{ code: "import type { T } from '../types/t.type.js';", errors: [{ messageId: 'relativeParent' }] },
{ code: "export { y } from '../lib/y.js';", errors: [{ messageId: 'relativeParent' }] },
// valid — same-dir, alias, and DYNAMIC import (bundler carve-out):
{ code: "import { x } from './x.js';" },
{ code: "import { x } from 'lib/x.js';" },
{ code: "const m = await import('../mcp/thing.js');" },
{ code: "const p = import('../mcp/thing.js');" },
```

- [ ] **Step 2: Run, verify fail** (rule not defined yet).

- [ ] **Step 3: Implement.** A `Rule.RuleModule` whose `create` returns handlers for `ImportDeclaration` and `ExportNamedDeclaration`/`ExportAllDeclaration` (which carry a `source`): if `node.source.value` is a string starting with `../`, report `messageId: 'relativeParent'` ("Use a configured path alias instead of a `../` parent import."). Do **not** handle `ImportExpression` (dynamic `import()`) or `CallExpression`/`require` — leaving them unreported is the bundler carve-out. Register in `src/plugin.ts`; wire `'dabay6/no-relative-parent-import': 'error'` in the main `withTypescript` rules block (NOT in the tests-off block).

- [ ] **Step 4: Run tests + typecheck.** PASS.

- [ ] **Step 5: Commit:** `feat(rules)!: add dabay6/no-relative-parent-import`.

---

### Task 4: New JSDoc pair + shared classifier

**Files:** Create `src/rules/jsdoc-classify.ts`, `src/rules/require-jsdoc-public.ts`, `src/rules/require-jsdoc-internal.ts`, and `__tests__/require-jsdoc-public.test.ts` + `__tests__/require-jsdoc-internal.test.ts`; Modify `src/plugin.ts`, `src/typescript.ts`.

**Interfaces:** Produces `require-jsdoc-public` (error) + `require-jsdoc-internal` (warn); `jsdoc-classify.ts` exports helpers both consume.

**Edge-case decisions (resolving the spec's open item):** function **overloads** → require JSDoc on the implementation signature only (overload-signature declarations exempt); **getters/setters** → exempt (trivial accessors); **object-literal shorthand methods** (`{ foo() {} }`) → exempt (not standalone); **re-exports** (`export { foo } from …`) → N/A (no declaration to document).

- [ ] **Step 1: Write the classifier + a "has leading JSDoc?" check** in `jsdoc-classify.ts`:
  - `isDocumentableFunction(node)` → true for `FunctionDeclaration`, a class `MethodDefinition` (kind `method`/`constructor`, NOT `get`/`set`), and a `VariableDeclarator`/`PropertyDefinition` whose init is an `ArrowFunctionExpression`/`FunctionExpression` **at module top level or class body** (not nested inside a function body, not an inline call argument).
  - `isPublic(node)` → exported (declaration under `ExportNamedDeclaration`/`ExportDefaultDeclaration`, or top-level then exported by specifier) OR a class method whose `accessibility` is not `private`/`protected`.
  - `hasJsDoc(node, sourceCode)` → a `Block` comment starting with `*` immediately preceding the node.

- [ ] **Step 2: Write tests** for both rules (public + internal fixtures), e.g.:

```ts
// require-jsdoc-public — invalid (no doc): 'export function f() {}' ; 'export const g = () => {};'
//   class { foo() {} }  (public method)
// require-jsdoc-public — valid: '/** doc */ export function f() {}' ; a NON-exported 'function h() {}' (that's internal, not public)
//   class { private p() {} } ; 'arr.map(x => x)' (inline callback)
// require-jsdoc-internal — invalid: 'function h() {}' ; 'const helper = () => {};' ; class { private p() {} }
// require-jsdoc-internal — valid: '/** doc */ function h() {}' ; 'export function f() {}' (that's public, not internal) ; 'arr.map(x => x)'
```

- [ ] **Step 3: Run, verify fail.**

- [ ] **Step 4: Implement both rules.** `require-jsdoc-public`: on each `isDocumentableFunction` node that `isPublic` and lacks `hasJsDoc` → report `messageId: 'missingPublic'`. `require-jsdoc-internal`: same for nodes that are documentable, **not** public, and lack JSDoc → `messageId: 'missingInternal'`. Register both in `src/plugin.ts`; wire `'dabay6/require-jsdoc-public': 'error'` and `'dabay6/require-jsdoc-internal': 'warn'` in the main block, both `off` in the tests block.

- [ ] **Step 5: Run tests + typecheck.** PASS.

- [ ] **Step 6: Commit:** `feat(rules)!: add tiered require-jsdoc-public/-internal`.

---

### Task 5: Preset-severity test, docs, migration note

**Files:** Modify `README.md`; Create `docs/migrations/<n>-v3-dabay6-convention-rules.md`; Test `__tests__/typescript-preset.test.ts` (or extend the existing preset test if one exists — check `__tests__/base.test.ts`/`index.test.ts`).

- [ ] **Step 1: Add a preset-severity test** — build the `withTypescript()` config and assert the five rules resolve to the severities in Global Constraints (three `error`, `require-jsdoc-internal` `warn`), and that all four type-hygiene/JSDoc rules are `off` for a `*.test.ts` file while `no-relative-parent-import` stays `error`.

- [ ] **Step 2: Run it.** PASS.

- [ ] **Step 3: Docs.** README: document the four new/extended rules + the rename. `docs/migrations/<n>-v3-dabay6-convention-rules.md` (number per existing `docs/migrations/` files): the rule rename (`no-exported-type-outside-type-file` → `no-type-outside-type-file`), the new errors consumers will see, and that consumers fix violations on upgrade.

- [ ] **Step 4: Full gate.** `npm run typecheck && npm run lint && npm test && npm run build` — all clean.

- [ ] **Step 5: Commit:** `docs(rules): document v3 dabay6-convention rules + migration note`.

---

## Self-Review

**Spec coverage:** rule #1 → Task 1; rule #2 (extend+rename) → Task 2; rule #3 → Task 3; rule #4 pair → Task 4; severities/test-exemptions/preset → Task 5 (+ per-task wiring); release v3 → Global Constraints (breaking commit markers) + Task 5 docs; open items → resolved (Task 4 edge cases; Task 2 Step 1 rename grep). All spec sections map.

**Placeholder scan:** test snippets show concrete cases; the `messageId: /* reuse existing */` note in Task 2 points the implementer to keep the rule's current messageId (read it from the file) — acceptable (the exact id is in the file being edited), not a gap. `<n>` in the migration filename is a literal "next number" instruction. No "TODO"/"handle edge cases" steps.

**Consistency:** rule names (`no-type-outside-type-file`, `no-relative-parent-import`, `require-jsdoc-public`, `require-jsdoc-internal`) used consistently across plugin registration, preset wiring, and tests; `jsdoc-classify.ts` helper names (`isDocumentableFunction`/`isPublic`/`hasJsDoc`) used in both Task 4 rules.
