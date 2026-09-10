# `withWorkspace` follow-ups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two additive refinements to `withWorkspace` (v4.3.0): an optional `tsconfigPath` to override the boundaries resolver tsconfig, and widening the deep-import companion block's globs to cover JS as well as TS.

**Architecture:** Both changes are local to `src/workspace.ts` (+ its options type). `tsconfigPath` feeds the existing `boundariesBlock({ resolverProject })`; the widened glob constant feeds the existing `publicApiImportsBlock`.

**Tech Stack:** ESLint 10 flat config, `eslint-plugin-boundaries`, `typescript-eslint`, Vitest 4, tsup, Biome + ESLint self-lint gate.

## Global Constraints

- **Version:** v4.3.0 (minor, additive, non-breaking). Commits `feat(config):`. Current version 4.2.0.
- **Behavior when `tsconfigPath` is omitted must be byte-identical to today** (`<rootDir>/tsconfig.json`). The widened globs are a strict superset (only add coverage).
- **Conventions:** exported types one-per-file in `src/types/*.type.ts` with JSDoc; module-level functions need JSDoc (`require-jsdoc-internal`); relative `./` imports with `.ts` extensions.
- **Commitlint** (husky): header ≤72, body ≤100, blank line before the `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` trailer; commit via `git commit -F -`. cspell → `.cspell/dabay6.txt` or reword. Never `--no-verify`. Stale `.git/index.lock` → confirm no git process before removing.
- **Gate:** `npm run typecheck && npm run test && npm run build && npm run lint` (`build` before `lint`).

---

## Task 1: `tsconfigPath` option + widen companion globs

**Files:**
- Modify: `src/types/with-workspace-options.type.ts`, `src/workspace.ts`, `__tests__/workspace.test.ts`

**Interfaces:**
- Produces: `WithWorkspaceOptions.tsconfigPath?: string`; `withWorkspace` resolves it to the `resolverProject` (relative → under `rootDir`, absolute → as-is; default `<rootDir>/tsconfig.json`). The `dabay6/workspace-imports` block's `files` now includes JS + TS extensions.

- [ ] **Step 1: Write the failing unit tests**

Append to `__tests__/workspace.test.ts` (inside the existing `describe('withWorkspace generator', …)` block). These reuse the file's existing `ROOT`/`base` helpers:

```ts
  test('tsconfigPath omitted → resolver project is <rootDir>/tsconfig.json', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as { typescript: { project: string } }).typescript.project;

    expect(project).toBe(require('node:path').join(ROOT, 'tsconfig.json'));
  });

  test('relative tsconfigPath resolves under rootDir', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: 'tsconfig.eslint.json' });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as { typescript: { project: string } }).typescript.project;

    expect(project).toBe(require('node:path').join(ROOT, 'tsconfig.eslint.json'));
  });

  test('absolute tsconfigPath is used verbatim', () => {
    const abs = require('node:path').resolve(ROOT, 'packages', 'tsconfig.base.json');
    const cfg = withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: abs });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as { typescript: { project: string } }).typescript.project;

    expect(project).toBe(abs);
  });

  test('publicApiImports block globs cover both TS and JS files', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace-imports' })!;

    expect(block.files).toContain('**/*.ts');
    expect(block.files).toContain('**/*.js');
    expect(block.files).toContain('**/*.mjs');
  });
```

> If the file uses ESM `import` style only, replace `require('node:path')` with a top-of-file `import path from 'node:path';` (check the file's existing imports and match its style; the assertions just need `path.join`/`path.resolve`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run __tests__/workspace.test.ts`
Expected: the three `tsconfigPath` tests fail (option ignored) and the JS-glob test fails (only TS globs present). (The omitted-default test may already pass.)

- [ ] **Step 3: Add the `tsconfigPath` option to the type**

In `src/types/with-workspace-options.type.ts`, add (alphabetical — after `scope`):
```ts
  /**
   * Path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to
   * their source, for boundaries classification. A relative path resolves under
   * `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`.
   */
  tsconfigPath?: string;
```

- [ ] **Step 4: Widen the companion glob constant**

In `src/workspace.ts`, replace the `TS_FILES` constant (line ~10) with a widened, renamed constant:
```ts
/** File globs the workspace-imports companion block applies `no-restricted-imports` to (JS + TS). */
const IMPORT_RULE_FILES = [
  '**/*.ts',
  '**/*.tsx',
  '**/*.cts',
  '**/*.mts',
  '**/*.js',
  '**/*.jsx',
  '**/*.cjs',
  '**/*.mjs',
];
```
Update the single reference in `publicApiImportsBlock` (`files: TS_FILES` → `files: IMPORT_RULE_FILES`).

- [ ] **Step 5: Resolve `tsconfigPath` in `withWorkspace`**

In `src/workspace.ts`, add `tsconfigPath` to the destructured options and compute `resolverProject` from it (replacing the inline `path.join(rootDir, 'tsconfig.json')`):
```ts
export const withWorkspace = ({
  crossCutting = [],
  graph,
  ignore = [],
  packagesRoot = 'packages',
  publicApiImports,
  rootDir,
  scope,
  tsconfigPath,
}: WithWorkspaceOptions) => {
  const emitPublicApi = publicApiImports ?? Boolean(scope);

  if (emitPublicApi && scope == null) {
    throw new Error('withWorkspace: `publicApiImports` requires `scope` to be set.');
  }

  const resolverProject =
    tsconfigPath == null
      ? path.join(rootDir, 'tsconfig.json')
      : path.isAbsolute(tsconfigPath)
        ? tsconfigPath
        : path.join(rootDir, tsconfigPath);

  const { elements, rules } = buildGraph(graph, packagesRoot, crossCutting);
  const blocks = boundariesBlock({ elements, ignore, name: 'dabay6/workspace', resolverProject, rootDir, rules });

  if (emitPublicApi && scope != null) {
    return [...blocks, ...publicApiImportsBlock(scope)];
  }

  return blocks;
};
```
(`path` is already imported at the top of `src/workspace.ts`.)

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run __tests__/workspace.test.ts`
Expected: PASS (existing + 4 new).

- [ ] **Step 7: Typecheck + self-lint + behavior tests**

Run: `npm run typecheck && npm run build && npx eslint src && npx vitest run __tests__/workspace-behavior.test.ts`
Expected: clean; behavior tests still green (widened globs are a superset; TS fixture unaffected).

- [ ] **Step 8: Commit**

```bash
git add src/types/with-workspace-options.type.ts src/workspace.ts __tests__/workspace.test.ts
git commit -F - <<'EOF'
feat(config): add withWorkspace tsconfigPath + widen import-rule globs (#37)

tsconfigPath overrides the boundaries resolver tsconfig (relative under
rootDir, absolute as-is; default <rootDir>/tsconfig.json) for consumers
whose resolving tsconfig isn't at the root. The deep-import companion
block now globs JS as well as TS so deep imports from .js/.jsx/.cjs/.mjs
files are also flagged.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

---

## Task 2: Docs, full gate, release prep

**Files:** Modify `README.md`; Create `docs/migrations/2026-07-10-v4.3-workspace-followups.md`.

- [ ] **Step 1: Full gate**

Run: `npm run typecheck && npm run test && npm run build && npm run lint` → all green. Fix any self-lint error without weakening a rule; re-run.

- [ ] **Step 2: README**

In the `withWorkspace` subsection of the **Architectural boundaries** section:
- Document the new `tsconfigPath` option (relative-under-`rootDir` / absolute / default `<rootDir>/tsconfig.json`).
- Update the resolver-precondition callout to mention `tsconfigPath` as the escape hatch when the resolving tsconfig isn't at `<rootDir>/tsconfig.json`.
- Note that the deep-import (`publicApiImports`) rule now covers JS as well as TS files.
Match the existing option-doc style.

- [ ] **Step 3: Migration note**

Create `docs/migrations/2026-07-10-v4.3-workspace-followups.md` (match the format of the existing notes under `docs/migrations/`): v4.3.0 additive; the new `tsconfigPath` option (with a when-to-use example — a non-root resolving tsconfig); and the widened deep-import coverage (now flags deep imports in JS files too — consumers with JS files may see new `no-restricted-imports` reports). Reference #37.

- [ ] **Step 4: Re-run the full gate** → all green.

- [ ] **Step 5: Commit docs**

```bash
git add README.md docs/migrations/2026-07-10-v4.3-workspace-followups.md
git commit -F - <<'EOF'
docs(config): document withWorkspace tsconfigPath + wider import globs (#37)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

> **Do NOT push or open a PR** — the controller handles the final review and branch finishing separately.

---

## Self-Review

**1. Spec coverage:** `tsconfigPath` option (type + resolution: relative/absolute/default) → Task 1 Steps 3,5 ✓; widened companion globs (JS+TS, renamed constant) → Task 1 Step 4 ✓; unit tests for both → Task 1 Step 1 ✓; behavior tests stay green → Task 1 Step 7 ✓; README + migration + gate + v4.3.0 → Task 2 ✓. Non-goals (no `publicApiImportFiles` option; graph block coverage unchanged) respected.

**2. Placeholder scan:** No TBD/TODO; every code step shows complete code; the `require` vs `import path` note is an explicit style-match instruction, not a placeholder.

**3. Type consistency:** `tsconfigPath?: string` added in Step 3 matches the destructure + resolution in Step 5 and the tests in Step 1. `IMPORT_RULE_FILES` (Step 4) replaces `TS_FILES` at its single use site. The `import/resolver.typescript.project` path shape asserted in Step 1 matches what `boundariesBlock` emits (`src/boundaries-block.ts`).
