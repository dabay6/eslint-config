# `withWorkspace` — monorepo boundaries (#37) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a third boundary factory, `withWorkspace`, enforcing a fully-configurable one-way cross-package dependency graph for a monorepo (matched by package source path) plus an opt-in deep-import restriction — shipped as v4.2.0.

**Architecture:** `withWorkspace` compiles a `graph` (package → allow-list) into `eslint-plugin-boundaries` `elements` (matched by each package's **source-directory** glob) + dependency `rules`, fed to the Phase-1 `boundariesBlock`, and (default when a `scope` is given) appends a companion `no-restricted-imports` block. **Task 1 (a spike) already ran** and resolved the key mechanism: boundaries@6.0.2 matches elements by file path only, so this is path-based.

**Tech Stack:** ESLint 10 flat config, `eslint-plugin-boundaries` 6.0.2, `typescript-eslint`, Vitest 4 (`RuleTester` + real `ESLint` fixture runs), tsup, Biome + ESLint self-lint gate.

## Global Constraints

- **Version:** v4.2.0 (minor, additive). New export; no change to existing behavior. Commits `feat(config):`. Current version 4.1.0.
- **Path-based, fully configurable — nothing hard-coded:** no default graph, no assumed scope/layout/package-names. Elements match each package's **source directory** (a file-path glob), NOT import name — boundaries@6.0.2 only matches file paths (Task-1 spike, conclusive). The consumer supplies `rootDir`, `packagesRoot`/per-package `path`, `scope`, and `graph`.
- **Reuse Phase 1:** build on `boundariesBlock` (`src/boundaries-block.ts`); generator mirrors `buildGraph` in `src/architecture.ts` (per-node element + modern object-selector rule `{ from: [{type}], allow: [{to:{type}}] }`, `default: 'disallow'`). No self-allow — `boundaries/dependencies` skips same-element deps (`checkInternals: false`).
- **Names:** factory `withWorkspace`; boundaries block `dabay6/workspace`; companion block `dabay6/workspace-imports`.
- **Resolver:** boundaries reads the legacy **`import/resolver`** settings key (not `import-x/resolver`) to resolve scoped-package imports to package source. `withWorkspace` configures it via a small backward-compatible `boundariesBlock` extension (`resolverProject?: string`, default `<rootDir>/tsconfig.json`).
- **Conventions:** exported types one-per-file in `src/types/*.type.ts` with JSDoc; factory/rule files import via relative `./` paths with `.ts` extensions; nested object types inside an exported type alias are allowed (`WithTypescriptOptions.testFiles` precedent). Validation throws `withWorkspace: …` on misconfig.
- **Commitlint** (husky): header ≤72, body ≤100, blank line before the `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` trailer; commit via `git commit -F -`. cspell → `.cspell/dabay6.txt` or reword. Never `--no-verify`. Stale `.git/index.lock` → confirm no git process before removing.
- **Gate:** `npm run typecheck && npm run test && npm run build && npm run lint` (`build` before `lint`).

---

## File Structure

**New:** `src/workspace.ts`, `src/types/with-workspace-options.type.ts`, `src/types/package-spec.type.ts`, `__tests__/workspace.test.ts`, `__tests__/workspace-behavior.test.ts`.
**Reuse:** `__tests__/fixtures/workspace/**` (built by the Task-1 spike, file-path-element based).
**Modify:** `src/boundaries-block.ts` + `src/types/boundaries-block-options.type.ts` (add `resolverProject?`), `src/index.ts` (export), `__tests__/index.test.ts`, `README.md`, `docs/migrations/2026-07-09-v4.2-workspace-boundaries.md`.

---

## Task 1: Spike — boundaries matching mechanism + fixture — ✅ DONE (commit 3280426)

**Outcome (do not re-run):** `eslint-plugin-boundaries@6.0.2` classifies elements by **file path only** — import-specifier patterns match nothing; `boundaries/element-types` is a deprecated alias of `boundaries/dependencies` (`RULE_MODE = 'dependencies'`, no `boundariesBlock` rule-mode change). The working mechanism is file-path-per-package elements (`packages/<pkg>/**`) matched by source dir; cross-package imports must resolve via the **`import/resolver`** (legacy key) typescript resolver + tsconfig `paths`; intra-package deps are skipped (`checkInternals: false`). The fixture (`__tests__/fixtures/workspace/**`) and `__tests__/workspace-mechanism.test.ts` are committed and reusable. See `.superpowers/sdd/task-1-report.md` for the raw evidence and exact resolver settings.

---

## Task 2: `withWorkspace` factory (types, generator, resolver, part B, export)

**Files:**
- Create: `src/types/package-spec.type.ts`, `src/types/with-workspace-options.type.ts`, `src/workspace.ts`, `__tests__/workspace.test.ts`
- Modify: `src/boundaries-block.ts`, `src/types/boundaries-block-options.type.ts`, `src/index.ts`, `__tests__/index.test.ts`

**Interfaces:**
- Consumes: `boundariesBlock({ elements, ignore, name, resolverProject?, rootDir, rules })`.
- Produces: `withWorkspace(options): ConfigArray`; types `PackageSpec`, `WithWorkspaceOptions`.

- [ ] **Step 1: Extend `boundariesBlock` with an optional resolver project**

In `src/types/boundaries-block-options.type.ts`, add `resolverProject?: string` (with JSDoc: absolute path to the tsconfig used to resolve scoped-package imports; when set, adds the `import/resolver` typescript setting).

In `src/boundaries-block.ts`, add `resolverProject` to the destructured params and merge the resolver setting only when it is set. Change the `settings` block to:
```ts
    settings: {
      'boundaries/elements': elements,
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootDir,
      ...(resolverProject == null
        ? {}
        : { 'import/resolver': { typescript: { alwaysTryTypes: true, project: resolverProject } } }),
    },
```
Phase-1 callers omit `resolverProject` → unchanged. Run `npx vitest run __tests__/architecture-behavior.test.ts __tests__/boundaries-characterization.test.ts` to confirm Phase 1 is unaffected.

- [ ] **Step 2: Write the failing generator unit tests**

Create `__tests__/workspace.test.ts`:

```ts
import { describe, expect, test } from 'vitest';

import { withWorkspace } from '@/workspace.ts';

const ROOT = process.cwd();
const base = { rootDir: ROOT, scope: '@ent' };

/** The dabay6/workspace block's boundaries elements + dependency rules. */
const boundaries = (cfg: ReturnType<typeof withWorkspace>) => {
  const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
  const deps = (block.rules!['boundaries/dependencies'] as [string, { rules: unknown[] }])[1].rules;

  return { elements: block.settings!['boundaries/elements'] as Array<{ pattern: string[]; type: string }>, deps };
};

describe('withWorkspace generator', () => {
  test('string[] spec → element with default ${packagesRoot}/${name}/** pattern + allow rule', () => {
    const { elements, deps } = boundaries(
      withWorkspace({ ...base, graph: { core: ['types'], types: [] } })
    );

    expect(elements).toContainEqual({ pattern: ['packages/core/**'], type: 'core' });
    expect(elements).toContainEqual({ pattern: ['packages/types/**'], type: 'types' });
    expect(deps).toContainEqual({ allow: [{ to: { type: 'types' } }], from: [{ type: 'core' }] });
    expect(deps).toContainEqual({ allow: [], from: [{ type: 'types' }] });
  });

  test('packagesRoot changes the default pattern base', () => {
    const { elements } = boundaries(
      withWorkspace({ ...base, graph: { core: [] }, packagesRoot: 'clients/packages' })
    );

    expect(elements).toContainEqual({ pattern: ['clients/packages/core/**'], type: 'core' });
  });

  test('object spec path override is used verbatim (string or array)', () => {
    const { elements } = boundaries(
      withWorkspace({ ...base, graph: { app: { canImport: ['core'], path: 'clients/apps/*' }, core: [] } })
    );

    expect(elements).toContainEqual({ pattern: ['clients/apps/*'], type: 'app' });
  });

  test('crossCutting appended to non-cross-cutting packages, deduped, not self-added', () => {
    const { deps } = boundaries(
      withWorkspace({ ...base, crossCutting: ['test-utils'], graph: { core: ['types'], types: [], 'test-utils': ['core'] } })
    );

    expect(deps).toContainEqual({ allow: [{ to: { type: 'types' } }, { to: { type: 'test-utils' } }], from: [{ type: 'core' }] });
    expect(deps).toContainEqual({ allow: [{ to: { type: 'test-utils' } }], from: [{ type: 'types' }] });
    expect(deps).toContainEqual({ allow: [{ to: { type: 'core' } }], from: [{ type: 'test-utils' }] });
  });

  test('sets import/resolver to <rootDir>/tsconfig.json', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const resolver = block.settings!['import/resolver'] as { typescript: { project: string } };

    expect(resolver.typescript.project).toContain('tsconfig.json');
  });

  test('publicApiImports defaults on when scope is given → dabay6/workspace-imports with a group', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace-imports' })!;
    const opt = (block.rules!['no-restricted-imports'] as [string, { patterns: Array<{ group: string[] }> }])[1];

    expect(opt.patterns[0].group).toEqual(['@ent/*/*', '@ent/*/**']);
  });

  test('no scope → no companion block (publicApiImports defaults off)', () => {
    const cfg = withWorkspace({ graph: { core: [] }, rootDir: ROOT });

    expect(cfg.some((c) => { return c.name === 'dabay6/workspace-imports' })).toBe(false);
  });

  test('publicApiImports:true without scope throws', () => {
    expect(() => { return withWorkspace({ graph: { core: [] }, publicApiImports: true, rootDir: ROOT }) }).toThrow(/withWorkspace/);
  });

  test('throws on a canImport target not present in graph', () => {
    expect(() => { return withWorkspace({ ...base, graph: { core: ['nope'] } }) }).toThrow(/withWorkspace/);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run __tests__/workspace.test.ts`
Expected: FAIL — `@/workspace.ts` unresolved.

- [ ] **Step 4: Create the types**

`src/types/package-spec.type.ts`:
```ts
/**
 * One package's rule in a workspace graph: either a bare allow-list (the element
 * matches the default source path `${packagesRoot}/${name}/**`), or an object that
 * overrides the source-path glob(s) — e.g. an app under `clients/apps/*`.
 */
export type PackageSpec = string[] | { canImport: string[]; path?: string | string[] };
```

`src/types/with-workspace-options.type.ts`:
```ts
import type { PackageSpec } from './package-spec.type.ts';

/** Options for {@link withWorkspace}. */
export type WithWorkspaceOptions = {
  /** Package names auto-appended to every OTHER package's allow-list (e.g. `['test-utils']`). Default `[]`. */
  crossCutting?: string[];
  /** The package dependency graph. REQUIRED — no default. Key = package name (and default source dir). */
  graph: Record<string, PackageSpec>;
  /** Import patterns treated as external (boundaries ignores them). Default `[]`. */
  ignore?: string[];
  /** Where packages live, relative to `rootDir`; builds the default pattern `${packagesRoot}/${name}/**`. Default `'packages'`. */
  packagesRoot?: string;
  /** Emit the deep-import companion block. Default `Boolean(scope)`. Throws if `true` without `scope`. */
  publicApiImports?: boolean;
  /** Anchors `boundaries/root-path`; `path` patterns resolve under it. */
  rootDir: string;
  /** Import-name prefix (e.g. `'@enterprise'`), used ONLY by the part-B public-name rule. */
  scope?: string;
};
```

- [ ] **Step 5: Write the factory + generator**

Create `src/workspace.ts`:
```ts
import path from 'node:path';
import tseslint from 'typescript-eslint';

import type { PackageSpec } from './types/package-spec.type.ts';
import type { WithWorkspaceOptions } from './types/with-workspace-options.type.ts';

import { boundariesBlock } from './boundaries-block.ts';

const TS_FILES = ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'];

/** Normalize a {@link PackageSpec} to its object form. */
const normalize = (spec: PackageSpec): { canImport: string[]; path?: string | string[] } => {
  return Array.isArray(spec) ? { canImport: spec } : spec;
};

/** Compile a workspace graph into boundaries `elements` (by source path) + dependency `rules`. */
const buildGraph = (
  graph: Record<string, PackageSpec>,
  packagesRoot: string,
  crossCutting: string[]
) => {
  const names = new Set(Object.keys(graph));

  for (const target of crossCutting) {
    if (!names.has(target)) {
      throw new Error(`withWorkspace: crossCutting entry "${target}" is not a package in \`graph\`.`);
    }
  }

  const crossSet = new Set(crossCutting);
  const elements: unknown[] = [];
  const rules: unknown[] = [];

  for (const [name, spec] of Object.entries(graph)) {
    const { canImport, path: pathOverride } = normalize(spec);

    for (const target of canImport) {
      if (!names.has(target)) {
        throw new Error(`withWorkspace: package "${name}" allows "${target}", which is not a package in \`graph\`.`);
      }
    }

    const patterns =
      pathOverride == null
        ? [`${packagesRoot}/${name}/**`]
        : Array.isArray(pathOverride)
          ? pathOverride
          : [pathOverride];

    elements.push({ pattern: patterns, type: name });

    const allowNames = crossSet.has(name) ? canImport : [...canImport, ...crossCutting];
    const unique = [...new Set(allowNames)];

    rules.push({ allow: unique.map((type) => { return { to: { type } } }), from: [{ type: name }] });
  }

  return { elements, rules };
};

/** The opt-in `no-restricted-imports` companion block forbidding deep workspace-package imports. */
const publicApiImportsBlock = (scope: string) => {
  // tseslint.config() is deprecated in favour of defineConfig(); runtime identical (see boundaries-block.ts).
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    files: TS_FILES,
    name: 'dabay6/workspace-imports',
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [`${scope}/*/*`, `${scope}/*/**`],
              message: `Import a workspace package by its public entry (\`${scope}/<pkg>\`), not a deep internal path.`,
            },
          ],
        },
      ],
    },
  });
};

/**
 * Enforce a one-way cross-package dependency graph for a monorepo, wrapping
 * eslint-plugin-boundaries. Packages are matched by their source directory
 * (`${packagesRoot}/${name}/**`, or a per-package `path`); a cross-package import
 * is governed once it resolves into the matched package (see the README resolver
 * note). Spread after a preset:
 *
 *   export default [...withReact({ tsconfigRootDir: import.meta.dirname }),
 *                   ...withWorkspace({ rootDir: import.meta.dirname, scope: '@ent', graph: {…} })];
 *
 * @param options - Root dir, packages root, graph, optional cross-cutting layer(s), scope, public-API-import toggle, ignores.
 * @returns A typescript-eslint flat-config array.
 */
export const withWorkspace = ({
  crossCutting = [],
  graph,
  ignore = [],
  packagesRoot = 'packages',
  publicApiImports,
  rootDir,
  scope,
}: WithWorkspaceOptions) => {
  const emitPublicApi = publicApiImports ?? Boolean(scope);

  if (emitPublicApi && scope == null) {
    throw new Error('withWorkspace: `publicApiImports` requires `scope` to be set.');
  }

  const { elements, rules } = buildGraph(graph, packagesRoot, crossCutting);
  const blocks = boundariesBlock({
    elements,
    ignore,
    name: 'dabay6/workspace',
    resolverProject: path.join(rootDir, 'tsconfig.json'),
    rootDir,
    rules,
  });

  return emitPublicApi ? [...blocks, ...publicApiImportsBlock(scope as string)] : blocks;
};
```

- [ ] **Step 6: Export from the index**

In `src/index.ts` add (matching the existing `withArchitecture` export + `With*Options` re-export forms):
```ts
export { withWorkspace } from './workspace.ts';
```
```ts
export type { WithWorkspaceOptions } from './types/with-workspace-options.type.ts';
```

- [ ] **Step 7: Add the export-surface test**

In `__tests__/index.test.ts`:
```ts
  test('exposes the withWorkspace factory', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withWorkspace).toBe('function');
  });
```

- [ ] **Step 8: Run tests to verify they pass**

Run: `npx vitest run __tests__/workspace.test.ts __tests__/index.test.ts`
Expected: PASS.

- [ ] **Step 9: Typecheck + self-lint**

Run: `npm run typecheck && npm run build && npx eslint src`
Expected: clean. (If `dabay6/no-inline-object-type` flags the `PackageSpec` object member, move it to its own `.type.ts` — but the `WithTypescriptOptions.testFiles` precedent says nested object types in an alias are not flagged.)

- [ ] **Step 10: Commit**

```bash
git add src/types/package-spec.type.ts src/types/with-workspace-options.type.ts src/workspace.ts src/boundaries-block.ts src/types/boundaries-block-options.type.ts src/index.ts __tests__/workspace.test.ts __tests__/index.test.ts
git commit -F - <<'EOF'
feat(config): add withWorkspace monorepo boundary factory (#37)

Compiles a configurable package graph (packagesRoot/path + graph +
crossCutting) into eslint-plugin-boundaries elements matched by package
source directory, via the Phase-1 boundariesBlock (which gains an optional
resolverProject so scoped imports resolve to package source). No default
graph. Opt-in publicApiImports (default when a scope is given) emits a
no-restricted-imports block forbidding deep subpath imports into a package.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

---

## Task 3: Behavior tests (real ESLint over the spike fixture)

**Files:**
- Create: `__tests__/workspace-behavior.test.ts`
- Possibly extend: `__tests__/fixtures/workspace/**` (add a deep-import file for part B)

**Interfaces:** consumes `withWorkspace` + the Task-1 fixture (`__tests__/fixtures/workspace/`, file-path elements, `@fix/*` scope, resolver settings documented in `.superpowers/sdd/task-1-report.md`).

- [ ] **Step 1: Write the behavior tests**

Model on `__tests__/workspace-mechanism.test.ts` (the spike's harness — real `ESLint`, `lintBoundaries` from `__tests__/test-utils.ts`, the fixture's tsconfig + `import/resolver` settings). Point `withWorkspace` at the fixture:
```ts
withWorkspace({
  rootDir: <fixture dir>,
  scope: '@fix',
  packagesRoot: 'packages',
  crossCutting: ['test-utils'],
  graph: { ui: ['core', 'types'], core: ['types'], types: [], 'test-utils': ['core', 'types'] },
})
```
Assert (real ESLint over the fixture):
- `packages/core/bad.ts` (imports `@fix/ui`) → a `boundaries/dependencies` error.
- `packages/ui/index.ts` (imports `@fix/core`, `@fix/types`) → no boundaries error.
- a file importing `@fix/test-utils` → no boundaries error (cross-cutting).
- part B: a file importing `@fix/core/internal/thing` → a `no-restricted-imports` error; importing `@fix/core` → none.

Add fixture files as needed (e.g. `packages/ui/deep.ts` importing `@fix/core/internal/thing`, and `packages/core/internal/thing.ts` so it resolves). Ensure the fixture tsconfig `paths` and the `import/resolver` setting (per the Task-1 report) are wired so `@fix/*` resolves to package source.

- [ ] **Step 2: Run the behavior tests**

Run: `npx vitest run __tests__/workspace-behavior.test.ts`
Expected: PASS. (If scoped imports don't classify, re-check the `import/resolver` project path points at the fixture tsconfig — reuse the spike's exact settings.)

- [ ] **Step 3: Full suite**

Run: `npx vitest run`
Expected: all green.

- [ ] **Step 4: Commit**

```bash
git add __tests__/workspace-behavior.test.ts __tests__/fixtures/workspace
git commit -F - <<'EOF'
test(workspace): behavior tests for withWorkspace over a fixture monorepo (#37)

Real-ESLint: forbidden cross-package direction errors, allowed directions
and intra-package pass, cross-cutting test-utils importable by all, and the
publicApiImports deep-import restriction fires.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

---

## Task 4: Docs, full gate, release prep

**Files:** Modify `README.md`; Create `docs/migrations/2026-07-09-v4.2-workspace-boundaries.md`.

- [ ] **Step 1: Full gate** — `npm run typecheck && npm run test && npm run build && npm run lint` → all green (fix any self-lint error without weakening a rule; re-run).

- [ ] **Step 2: README** — extend the **Architectural boundaries** section with a `withWorkspace` subsection: `WithWorkspaceOptions`/`PackageSpec` shapes, `packagesRoot`/per-package `path`, `crossCutting`, `scope` + `publicApiImports`, the hand-rolled example, and — importantly — the **resolver / tsconfig-`paths` precondition** (a scoped import must resolve to the package's source for boundaries to classify it) and that matching is path-based. Match the `withArchitecture`/`withModularity` doc style.

- [ ] **Step 3: Migration note** — create `docs/migrations/2026-07-09-v4.2-workspace-boundaries.md` (match existing note format): v4.2.0 additive; before/after replacing a hand-rolled `withPackages`/`boundaries` block with `withWorkspace` (the consumer monorepo graph); the `crossCutting` sugar, `publicApiImports`, and the resolver precondition. Reference #37.

- [ ] **Step 4: Re-run the full gate** → all green.

- [ ] **Step 5: Commit docs**

```bash
git add README.md docs/migrations/2026-07-09-v4.2-workspace-boundaries.md
git commit -F - <<'EOF'
docs(config): document withWorkspace monorepo boundaries (#37)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
```

> **Do NOT push or open a PR** — the controller handles the final whole-branch review and branch finishing separately.

---

## Self-Review

**1. Spec coverage:** path-based generator (source-dir elements, `packagesRoot` default, per-package `path` override) → Task 2 ✓; `crossCutting` sugar (non-cross-cutting only, deduped) → Task 2 ✓; no self-allow (checkInternals) → Task 2 (generator omits it) ✓; resolver via `boundariesBlock.resolverProject` → Task 2 Step 1/5 ✓; part B `publicApiImports` default `Boolean(scope)`, throws when forced without scope → Task 2 ✓; validation throws → Task 2 ✓; export + test → Task 2 ✓; behavior over the spike fixture incl. resolver + deep-import → Task 3 ✓; README resolver precondition + migration + gate + v4.2.0 → Task 4 ✓. Task-1 spike outcome (path-based, dependencies rule) is recorded and consumed.

**2. Placeholder scan:** No TBD/TODO/"handle edge cases"; every code step shows complete code; Task 1 is a completed spike with its outcome recorded (not a placeholder).

**3. Type consistency:** `PackageSpec`/`WithWorkspaceOptions` (Task 2 Step 4) match the factory (Step 5) and tests (Step 2). `boundariesBlock` gains `resolverProject` (Step 1) consumed by `withWorkspace` (Step 5) and asserted (Step 2). Element shape `{ pattern: string[], type }` and rule shape `{ from: [{type}], allow: [{to:{type}}] }` consistent between generator (Step 5) and unit tests (Step 2), and match `boundariesBlock`'s existing input. Block names `dabay6/workspace` / `dabay6/workspace-imports` consistent across factory, unit tests, and behavior tests.
