# Config-tuning batch (#44 + #31) — design

- **Status:** Implemented (PR #47)
- **Issues:** #44 (no-namespace × consistent-type-imports conflict), #31 (per-file-subset secondary tsconfig project override)
- **Date:** 2026-07-09
- **Repo:** `@dabay6/eslint-config`

## Summary

Two small, independent, non-breaking config improvements batched into one cycle
(both `priority:soon`, both touch the TypeScript/base config layer):

- **#44** — the v4 rules (`@typescript-eslint/consistent-type-imports` at error +
  `import-x/no-namespace`) contradict each other for whole-module type references
  (`typeof import('x')`), forcing an `eslint-disable import-x/no-namespace` on the
  standard vitest `importOriginal<typeof import('x')>()` idiom (26 conversions /
  24 disables when the consumer project adopted v3.4.0). Fix: a custom `dabay6/no-namespace`
  that exempts type-only namespace imports (`import type * as X`), which are
  erased at compile time.
- **#31** — two packages in the consumer monorepo need a secondary `parserOptions.project`
  scoped to a file subset (`vite-plugins/**` → `tsconfig.node.json`;
  `packages/types` test files → `tsconfig.spec.json`). `withTypescript` has no
  typed option for this. Fix: add `testFiles.project` sugar + a general
  `projectOverrides` option.

Ships as **v4.1.0 (minor)**. Both changes are additive / non-breaking: #44
strictly *reduces* warnings (a namespace form that previously warned no longer
does); #31 adds opt-in options with no change to existing behavior.

## Non-goals

- #37 (architectural boundaries Phase 2 / monorepo) — a large feature with its
  own mandated design cycle; not part of this batch.
- Supporting an array-valued `project` (tsconfig can take `string[]`); both
  documented consumers need a single string — YAGNI. Revisit if a consumer needs it.
- Preserving the stock `import-x/no-namespace` `ignore` (module-glob) option in
  the custom rule; it is unused in the config today — YAGNI.

## #44 — custom `dabay6/no-namespace`

### Why a custom rule
The installed `eslint-plugin-import-x@4.17.1` `no-namespace` rule has only an
`ignore` (module-source glob) option — it fires on every
`ImportNamespaceSpecifier` regardless of `importKind`, so it cannot be told to
skip type-only imports. `consistent-type-imports` stays strict (error), so the
sanctioned replacement for a forbidden inline `import()` annotation is
`import type * as X` — which then trips `no-namespace`. A type-only namespace
import is erased at compile time (no runtime namespace object), so the rule's
rationale (discouraging runtime namespace objects / aiding tree-shaking) does
not apply to it. A small custom rule expresses exactly this exemption.

### Rule
- **File:** `src/rules/no-namespace.ts`.
- **Behavior:** subscribe `ImportNamespaceSpecifier`; report `messageId: 'noNamespace'`
  **unless** the enclosing `ImportDeclaration.importKind === 'type'`. Walk to the
  parent `ImportDeclaration` via a minimal shape cast (`as unknown as { importKind?: string }`
  on `node.parent`) following the repo's AST-cast convention.
- **Meta:** `type: 'suggestion'`, `schema: []`, message
  `'Unexpected namespace import.'` (mirrors the stock rule).
- **Register** in `src/plugin.ts` in alphabetical order: insert `no-namespace`
  between `no-jsx-ternary` and `no-relative-parent-import` (both the import line
  and the `rules` map entry).

### Wiring
In `src/base.ts`, the `enterprise/base` block:
- Add `dabay6: dabay6Plugin` to the block's `plugins` map and
  `import { dabay6Plugin } from './plugin.ts';` (no circular import — `plugin.ts`
  does not import `base.ts`).
- Replace `'import-x/no-namespace': 'warn'` with `'dabay6/no-namespace': 'warn'`
  (same severity, same scope — the base block governs all JS + TS files).

On JS files the custom rule behaves identically to the stock rule (JS has no
`import type`), so nothing regresses for base-only / JS consumers.

### Tests
`__tests__/no-namespace.test.ts` (RuleTester, tsParser):
- **invalid:** `import * as X from 'x';` (value namespace).
- **valid:** `import type * as X from 'x';` (type-only, exempt); `import { a } from 'x';`
  (named); `import D from 'x';` (default); a value namespace in a `.js`-style
  input still reported (confirms non-type path).

Base-preset assertion (in `__tests__/base.test.ts`): `dabay6/no-namespace` resolves
to `warn`, and `import-x/no-namespace` is no longer set by the base block.

## #31 — secondary tsconfig `project` overrides

### Options
Extend `src/types/with-typescript-options.type.ts`:
- Add `project?: string` to the existing `testFiles` object:
  `testFiles?: { globs?: string[]; off?: string[]; project?: string }`.
- Add a new top-level option:
  `projectOverrides?: { files: string[]; project: string }[]`.

### Wiring
In `withTypescript` (`src/typescript.ts`), after the main `dabay6/typescript` block
and the `dabay6/tests` block, before the final `dabay6/overrides` block, emit extra
flat-config blocks that override `languageOptions.parserOptions.project` for
their file subset (later blocks win for matching files in ESLint flat config):

1. If `testFiles.project` is set, emit one block scoped to the config's own
   computed `testFileGlobs` (the same `[...TEST_GLOBS, ...testFiles.globs]` array
   the `dabay6/tests` block uses — so the consumer never restates test globs):
   ```
   { files: testFileGlobs, name: 'dabay6/tsproject-tests',
     languageOptions: { parserOptions: { project: testFiles.project, tsconfigRootDir } } }
   ```
2. For each entry in `projectOverrides` (emitted AFTER the test block, so an
   explicit override can win over the test-file project):
   ```
   { files: override.files, name: `dabay6/tsproject-override-${i}`,
     languageOptions: { parserOptions: { project: override.project, tsconfigRootDir } } }
   ```

The `project` value is a single string, resolved relative to `tsconfigRootDir`
(matching the main block's `project: './tsconfig.json'` + `tsconfigRootDir`). The
override blocks set only `languageOptions.parserOptions`, not rules, so they do
not disturb the `dabay6/tests` rule-off block (which sets only rules).

### Ordering summary (within the `tseslint.config(...)` array)
main `dabay6/typescript` → `dabay6/tests` → `dabay6/tsproject-tests` (if any) →
`dabay6/tsproject-override-*` (if any) → `noUnsafeOff` (if `unsafe: false`) →
`dabay6/overrides` (if any).

### Tests
`__tests__/typescript-preset.test.ts` via `ESLint.calculateConfigForFile`
(reading `languageOptions.parserOptions.project`):
- a file under an override glob resolves to the override's project;
- a test file resolves to `testFiles.project` when set;
- a plain source `.ts` file keeps `./tsconfig.json`;
- when neither option is passed, no override blocks are emitted (behavior
  unchanged).

## Testing (both)

- Rule unit test for `dabay6/no-namespace` (valid + invalid + exemption).
- Preset assertions for #44 (base) and #31 (typescript preset).
- Full gate green: `npm run typecheck && npm run test && npm run build && npm run lint`
  (build precedes lint; self-lint uses built `dist/`; `warn`-level rules don't
  fail the gate). The self-lint must stay pristine — the base config dogfoods
  `dabay6/no-namespace`; the package's own source has no value namespace imports, so
  no new problems are expected.

## Release

Ships as **v4.1.0**. Commits: `feat(rules):` for #44, `feat(config):` for #31 —
neither is breaking. README updated (add `dabay6/no-namespace` to the rules list;
document `testFiles.project` + `projectOverrides` in the `withTypescript` options)
plus a short `docs/migrations` note. release-please cuts the minor from the
`feat` commits.

## Open items (pin during planning)

- Confirm `ImportDeclaration.importKind` is the correct discriminator for
  `import type * as X` under `@typescript-eslint/parser` (it is: type-only import
  declarations carry `importKind: 'type'`); the rule reads it off the
  specifier's parent.
- Confirm `ESLint.calculateConfigForFile` surfaces
  `languageOptions.parserOptions.project` in its resolved output for the #31
  assertions; if not, assert by inspecting the returned `withTypescript(...)`
  config array for the emitted override blocks instead.
