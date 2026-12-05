# Architectural boundaries Phase 2 — `withWorkspace` (monorepo) — design

- **Status:** Approved design (revised after the Task-1 spike), pending implementation
- **Issue:** #37 (Architectural boundaries Phase 2; umbrella #29). Phase 1 (`withArchitecture` / `withModularity`) shipped.
- **Date:** 2026-07-09
- **Repo:** `@dabay6/eslint-config`

## Summary

Phase 2 of the architectural-boundaries work. Adds a **third boundary factory**,
`withWorkspace`, that enforces a one-way cross-package dependency graph across a
monorepo's workspace packages (the consumer monorepo `withPackages` concern), plus an
opt-in companion rule forbidding deep subpath imports into a workspace package.
Reuses the Phase-1 `boundariesBlock` generator and the `with<Concern>` naming family.

Ships as **v4.2.0 (minor, additive)** — a new export, no change to existing behavior.

### Mechanism: matched by package source PATH (spike-confirmed)

A Task-1 spike established, empirically and conclusively, that
`eslint-plugin-boundaries@6.0.2` classifies elements by **file path only** — an
element `pattern` never matches raw import-specifier text, and
`boundaries/element-types` is merely a deprecated alias of `boundaries/dependencies`
(same matcher). The original idea of matching packages by import name (`@scope/ui`)
is therefore **not achievable** with the installed engine.

So `withWorkspace` keys each package off its **source directory** (a file-path
glob). A cross-package import (`import … from '@scope/ui'`) is governed only once it
**resolves** to a file inside the matched package directory; `withWorkspace`
configures the resolver so that works regardless of package manager (see Resolver
below). The consumer monorepo's `pattern: '@acme/ui'` config "works" only because pnpm's
workspace symlinks make that specifier resolve into the package and boundaries then
matches the resolved *path* — a pnpm-specific accident, not portable, which is why
this design matches paths explicitly.

### Fully configurable — nothing hard-coded (still holds)

Works for any monorepo: the consumer supplies `rootDir`, `packagesRoot` (or
per-package `path`), `scope`, and `graph`. The factory bakes in no scope, no layout,
no package names, and there is **no default graph**. It is *layout-configurable*
(the consumer declares where packages live) rather than *layout-agnostic*.

## Non-goals

- A default/standard graph (unlike `withArchitecture`'s `DABAY6_ARCHITECTURE_LAYERS`).
- Import-name element matching (proven impossible in boundaries@6.0.2).
- Enforcing relative cross-package escape imports (`../../other-pkg/src`) — hard to
  express generically; largely prevented by the graph. Part B targets deep imports
  via the package's public name.

## Public API

```ts
/** One package's rule: a bare allow-list, or an object overriding the source path glob(s). */
type PackageSpec =
  | string[]                                            // canImport; path defaults to `${packagesRoot}/${name}/**`
  | { canImport: string[]; path?: string | string[] }; // rootDir-relative file glob(s)

type WithWorkspaceOptions = {
  /** Anchors `boundaries/root-path`; all `path` patterns resolve under it. */
  rootDir: string;
  /** Where packages live, relative to rootDir. Builds the default per-package pattern `${packagesRoot}/${name}/**`. Default `'packages'`. */
  packagesRoot?: string;
  /** The package dependency graph. REQUIRED — no default. Key = package name (also the default dir name). */
  graph: Record<string, PackageSpec>;
  /** Package names auto-appended to every OTHER package's allow-list (e.g. `['test-utils']`). Default `[]`. */
  crossCutting?: string[];
  /** Import-name prefix (e.g. `'@enterprise'`) — used ONLY by the part-B public-name rule. */
  scope?: string;
  /** Emit the deep-import companion block. Default = `Boolean(scope)` (on when a scope is given). */
  publicApiImports?: boolean;
  /** Import patterns treated as external (boundaries ignores them). Default `[]`. */
  ignore?: string[];
};

export const withWorkspace: (options: WithWorkspaceOptions) => ConfigArray;
```

### Generator (internal — mirrors `buildGraph` in `architecture.ts`)

For each `[name, spec]` in `graph`:
- Normalize `spec` to `{ canImport, path? }` (`string[]` → `{ canImport: spec }`).
- **Element:** `{ type: name, pattern: <patterns> }` where `<patterns>` = the spec's
  `path` (normalized to an array) if given, else `[`${packagesRoot}/${name}/**`]`.
  (Match the exact element shape the spike proved works — a path glob, anchored via
  `boundaries/root-path = rootDir`; add `mode: 'file'` only if the spike's fixture used it.)
- **Allow-list:** `canImport`, plus every `crossCutting` entry **unless `name` is
  itself in `crossCutting`** (a cross-cutting package keeps exactly its own list).
  Deduped.
- **Rule:** `{ from: [{ type: name }], allow: allowList.map((t) => ({ to: { type: t } })) }`.

Feed `{ elements, ignore, name: 'dabay6/workspace', rootDir, rules }` to `boundariesBlock`
(modern `boundaries/dependencies` — no `boundariesBlock` rule-mode change needed).

**No self-allow is generated.** `boundaries/dependencies` skips same-element
("internal") dependencies by default (`checkInternals: false`), so intra-package
imports pass; `default: 'disallow'` governs only cross-package dependencies.

**Validation (throw `withWorkspace: …`):** every name in any `canImport` /
`crossCutting` list must be a key in `graph`.

### Resolver (required for cross-package classification)

Boundaries resolves each import to a target file, then classifies it by path. For a
scoped-package import (`@scope/ui`) to resolve to the package's **source** dir (so a
`${packagesRoot}/ui/**` element matches), a resolver must be configured. The spike
found boundaries reads the legacy **`import/resolver`** settings key (via
`eslint-module-utils/resolve`) — distinct from `withTypescript`'s `import-x/resolver`.

`withWorkspace` therefore configures `settings['import/resolver'] = { typescript: {
alwaysTryTypes: true, project: <rootDir>/tsconfig.json } }` on its block (via a small
backward-compatible `boundariesBlock` extension — see File structure). **Consumer
precondition (documented):** the project's tsconfig `paths` (or a workspace/tooling
resolver it points to) must map `@scope/<pkg>` to that package's source, or boundaries
cannot classify the target and the rule silently won't fire. Relative intra-package
imports need no special resolver (default node resolution), which is why Phase 1
never needed this key.

### Part B — `publicApiImports` companion block

`dabay6/workspace-imports`: stock `no-restricted-imports` with a `patterns` group derived
from `scope` — forbid `<scope>/<pkg>/<subpath>` (deep), require the bare `<scope>/<pkg>`
public entry. Group `['${scope}/*/*', '${scope}/*/**']`; scoped to the TS globs.
Default emitted = `Boolean(scope)` (on when a scope is given; a monorepo without a
scope simply doesn't get it). If `publicApiImports: true` is set explicitly without a
`scope`, throw a clear error. `no-restricted-imports` is single-valued — a consumer
needing their own must set `publicApiImports: false` and compose it themselves
(documented). The base/typescript presets don't set `no-restricted-imports` today
(confirm via the green self-lint gate), so no silent clobber.

### Consumption

```js
import { withReact, withWorkspace } from '@dabay6/eslint-config';

export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withWorkspace({
    rootDir: import.meta.dirname,
    scope: '@enterprise',
    packagesRoot: 'clients/packages',
    crossCutting: ['test-utils'],
    graph: {
      app:   { path: 'clients/apps/*', canImport: ['ui', 'api', 'hooks', 'core', 'types'] },
      ui:    ['hooks', 'core', 'types'],
      api:   ['types'],
      hooks: ['core', 'types'],
      core:  ['types'],
      types: [],
      'test-utils': ['ui', 'hooks', 'core', 'types'],
    },
  }),
];
```

Reproduces the consumer monorepo's `withPackages` graph (with `test-utils` supplied once via
`crossCutting`), keyed by real package paths, and adds the public-name import rule.

## File structure

- Create: `src/workspace.ts` (`withWorkspace` + generator + companion-block builder),
  `src/types/with-workspace-options.type.ts`, `src/types/package-spec.type.ts`.
- Modify: `src/boundaries-block.ts` + `src/types/boundaries-block-options.type.ts` —
  add an optional `resolverProject?: string`; when set, add the `import/resolver`
  typescript setting. Phase-1 callers omit it → unchanged.
- Modify: `src/index.ts` (export `withWorkspace` + `WithWorkspaceOptions`).
- Reuse: the Task-1 spike fixture `__tests__/fixtures/workspace/**` (already
  file-path-element based) + resolver settings from the spike report.
- Create: `__tests__/workspace.test.ts` (generator units),
  `__tests__/workspace-behavior.test.ts` (real-ESLint over the fixture).
- Modify: `__tests__/index.test.ts`, `README.md`, `docs/migrations/`.

## Testing

- **Generator unit tests:** `string[]` spec → element with default
  `${packagesRoot}/${name}/**` pattern; object spec `path` override used verbatim;
  `crossCutting` appended to non-cross-cutting packages only, deduped, cross-cutting
  package not self-augmented; `publicApiImports` on-with-scope / off-without / throws
  when forced without scope; validation throws on an unknown target.
- **Behavior tests (spike fixture):** real `ESLint` — forbidden cross-package
  direction errors, allowed directions pass, intra-package passes, `crossCutting`
  importable by all, and (part B) `@scope/pkg/deep` reported while `@scope/pkg` passes.
- **Resolver:** the behavior test must reproduce the spike's `import/resolver` setup so
  scoped imports resolve to package source and get classified.
- **Export test** + full gate green.

## Discoverability & documentation (hard requirement)

- Every option/type carries JSDoc; `withWorkspace` (+ `WithWorkspaceOptions`) exported
  from `src/index.ts`.
- README **Architectural boundaries** section gains a `withWorkspace` subsection: the
  `PackageSpec`/options shapes, `packagesRoot`/per-package `path`, `crossCutting`,
  `scope`+`publicApiImports`, the consumer monorepo example, the **resolver/tsconfig-paths
  precondition**, and a note that it is path-based (not import-name-based).
- `docs/migrations/2026-07-09-v4.2-workspace-boundaries.md`: replacing a hand-rolled
  `withPackages`/`boundaries` block with `withWorkspace`, incl. the resolver precondition.

## Release

**v4.2.0**, `feat(config):` commits (additive, non-breaking). release-please cuts the
minor (repo is squash-only → squash subject must keep a `feat:` prefix, else
`Release-As: 4.2.0`).

## Resolved / open items

- **RESOLVED (Task-1 spike):** boundaries@6.0.2 matches elements by file path only;
  `RULE_MODE = 'dependencies'` (element-types is a deprecated alias). Design is
  path-based as a result. Fixture + mechanism test committed (`3280426`).
- Confirm `${scope}/*/*` + `${scope}/*/**` forbids `@scope/pkg/sub` and deeper while
  allowing bare `@scope/pkg` (behavior test).
- Confirm `no-restricted-imports` is unset by the presets before emitting part B
  (green self-lint gate).
- Decide whether the `import/resolver` project path should be overridable
  (`tsconfigPath?`) or fixed to `<rootDir>/tsconfig.json` (default: fixed; add an
  option only if a consumer needs it — YAGNI).
