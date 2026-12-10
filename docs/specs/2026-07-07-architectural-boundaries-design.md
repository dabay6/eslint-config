# Architectural boundaries — design

- **Date:** 2026-07-07
- **Repo:** `dabay6/eslint-config`
- **Roadmap:** #29 (umbrella: friendlier boundary API). This spec covers **Phase 1** only.
- **Status:** proposed — pending review.

## Problem

Consumers that want to enforce architectural import boundaries currently hand-roll
`eslint-plugin-boundaries` config: a two-part `settings` (`boundaries/elements`) +
`rules` (`boundaries/element-types`, `boundaries/no-private`) block that runs to
~100–350 lines for even a standard layout (see the consumer monorepo app's
`eslint.config.mjs` and the consumer monorepo `withPackages` block). It is verbose,
repeats cross-cutting layers in every allow-list, and cannot be delivered through
the shared package at all — the `overrides` option is a rules-severity map and
cannot register a plugin or `settings`.

This package should provide a **friendlier, typed API** over
`eslint-plugin-boundaries` so a consumer gets architectural enforcement without
hand-writing the plugin's element graph.

## Scope & phasing

- **Phase 1 (this spec):** intra-project boundaries.
  - `withArchitecture` — a layered graph for **React apps** (the consumer monorepo app
    model: app / feature / component / context / hooks / store / global, with
    feature isolation, component/feature encapsulation, and a cycle-free
    context→hooks→store→global ordering).
  - `withModularity` — a structure-agnostic **public-API encapsulation** rule for
    plain-TS projects (packages/libs), plus special handling for the global
    `types` and `typings` folders.
- **Phase 2 (deferred, see #29 / a follow-up):** cross-package **monorepo**
  boundaries (`withMonorepoBoundaries`) — the consumer monorepo `withPackages` graph
  (one-way `@scope/*` package dependency rules) — plus the "import workspace
  packages by their public name, not internal aliases" `no-restricted-imports`
  rule. Not designed here.

## Mechanism (decided)

**Wrap `eslint-plugin-boundaries`, don't reimplement it.** The plugin already
solves the hard parts (import resolution across aliases/extensions, capture-group
semantics, private/uncle logic). This package:

- Adds `eslint-plugin-boundaries` to `dependencies` (the same way it bundles
  `eslint-plugin-unicorn`, `eslint-plugin-perfectionist`, etc.).
- Ships an **internal generator** that compiles a friendly layer spec into the
  plugin's `settings.boundaries/elements` + `rules.boundaries/element-types`
  (`default: 'disallow'`) + `rules.boundaries/no-private` (`allowUncles: true`).
- Exposes two factories built on that generator. The friendly API is the
  value-add; the plugin is the engine.

Both factories return a `tseslint.config(...)` array (a fresh array per call,
per repo convention) and are consumed as an appended block spread after a preset.
They are **factories, not zero-config `dabay6.configs.*` getters**, because they
require a `rootDir` (to anchor `boundaries/root-path`; ESLint may run from the
monorepo root, not the project dir).

## Public API

### `withArchitecture(options)` — layered React-app graph

```ts
type LayerSpec = {
  /** micromatch pattern(s) under `src`; capture groups `(*)` allowed. */
  path: string | string[];
  /** Layer names whose PUBLIC ROOT this layer may import. */
  canImport?: string[];
  /** Same-capture top-level files may import each other (for isolated layers). */
  siblings?: boolean;
  /** Generate a `<layer>-internal` element: root <-> its own internals; outsiders cannot reach internals. */
  encapsulated?: boolean;
};

type WithArchitectureOptions = {
  /** Anchors `boundaries/root-path` (like `withTypescript`'s `tsconfigRootDir`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /** The graph. Defaults to `DABAY6_ARCHITECTURE_LAYERS`. */
  layers?: Record<string, LayerSpec>;
  /** Import patterns treated as external (boundaries ignores them). Default `[]`. */
  ignore?: string[];
};

export const withArchitecture: (options: WithArchitectureOptions) => ConfigArray;
```

`layers` **is** the public builder — pass a custom `Record<string, LayerSpec>` for
a non-standard layout, or omit it for the dabay6 standard. No separate
`defineArchitecture` export is needed.

**Sugar expansion (generator):**

- `canImport: ['x']` → `{ from: [name], allow: ['x', …sugar] }` against a global
  `default: 'disallow'`.
- `encapsulated: true` → adds a `<name>-internal` element matching the layer
  path's folder-descent (`<dir>/(*)/(*)/**`); the root layer gains
  `['<name>-internal', { <cap>: '${from.<cap>}' }]` (import its own internals),
  the internal layer gains its own root + sibling internals, and **no outside
  layer** is allowed to import `<name>-internal`.
- `siblings: true` → adds `['<name>', { name: '${from.name}' }]` so same-capture
  top-level files import each other (needed for *isolated* layers that omit
  themselves from `canImport`).
- A layer that lists **itself** in `canImport` allows importing any peer's public
  root (open); a layer that omits itself is isolated.

### `DABAY6_ARCHITECTURE_LAYERS` — the standard React graph (exported data)

```ts
export const DABAY6_ARCHITECTURE_LAYERS = {
  app:       { path: 'app/**',
               canImport: ['feature', 'component', 'context', 'hooks', 'store', 'global'] },
  feature:   { path: 'features/(*)/*', siblings: true, encapsulated: true,
               canImport: ['component', 'context', 'hooks', 'store', 'global'] },
  component: { path: 'components/(*)/*', encapsulated: true,
               canImport: ['component', 'context', 'hooks', 'store', 'global'] },
  context:   { path: 'context/**', canImport: ['hooks', 'store', 'global'] },
  hooks:     { path: 'hooks/**',   canImport: ['store', 'global'] },
  store:     { path: 'store/**',   canImport: ['global'] },
  global:    { path: ['common/**', 'constants/**', 'types/**', 'utilities/**'],
               canImport: ['global'] },
};
```

This reproduces the consumer monorepo app rules: features are isolated from each other
(no `feature` in `canImport`; `siblings` lets a feature's own top-level files
import each other), components are freely composable (`component` in `canImport`)
but their internals are encapsulated, `context→hooks→store→global` is a one-way
ordering that prevents cycles, and `global` is a leaf that imports only itself.
It fixes a latent gap in the consumer monorepo's hand-rolled `component` rule by letting a
component root import its **own** internals (`encapsulated` guarantees this by
construction).

Exported as data so consumers can spread-and-extend rather than redefine.

### `withModularity(options)` — plain-TS folder encapsulation

```ts
type WithModularityOptions = {
  rootDir: string;      // anchors boundaries/root-path
  src?: string;         // default 'src'
  ignore?: string[];    // external import patterns to ignore
};

export const withModularity: (options: WithModularityOptions) => ConfigArray;
```

Structure-agnostic: every top-level folder under `src` is an encapsulated module,
with special handling for the global `types`/`typings` folders. Generated from a
fixed internal spec (not `layers`-configurable — there is no named architecture).

| Element | Pattern | May import | May be imported by |
|---|---|---|---|
| `typings` | `src/typings/**` | module roots, `types` | **no one** |
| `types` | `src/types/*` | only `types` / `types-internal` | everyone |
| `types-internal` | `src/types/(*)/**` | only `types` / `types-internal` | only `types` |
| `module` | `src/(*)/*` | any module root, `types`, own internals | anyone |
| `module-internal` | `src/(*)/(*)/**` | any module root, `types`, own siblings | only its own module |

- `types` is a self-contained shared-type island: it imports only itself and is
  importable by all. Its own sub-folders (`types-internal`, e.g.
  `src/types/literals/**`) are private to `types` — reachable from within
  `src/types` (through their `index.ts`, per `no-private`) but from nowhere else.
- `typings` holds ambient global `.d.ts` (consistent with the existing
  `dabay6/dts-in-typings` rule): it may import public APIs but nothing imports it.
- Every other top-level folder is a module whose public root
  (`src/<folder>/*` incl. `index.ts`) is importable by any other folder, while
  its sub-folders are private to it.
- Files directly under `src/` (e.g. `src/index.ts`, not in a sub-folder) are
  unmatched entry points and unconstrained.

**Element ordering is significant:** `typings`, `types`, and `types-internal`
must precede the generic `module`/`module-internal` patterns so `src/types/**`
and `src/typings/**` are not captured as generic modules
(`eslint-plugin-boundaries` classifies a file by the first matching element).

## Consumption

```js
// React app
import { withReact, withArchitecture } from '@dabay6/eslint-config';
export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withArchitecture({ rootDir: import.meta.dirname }),
];

// Plain-TS package
import { withTypescript, withModularity } from '@dabay6/eslint-config';
export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withModularity({ rootDir: import.meta.dirname }),
];

// Custom app graph
withArchitecture({ rootDir: import.meta.dirname, layers: { /* … */ } });
// or extend the standard
withArchitecture({ rootDir: import.meta.dirname,
  layers: { ...DABAY6_ARCHITECTURE_LAYERS, widgets: { path: 'widgets/(*)/*', encapsulated: true, canImport: ['global'] } } });
```

## Discoverability & documentation (hard requirement)

- Every option field and exported type carries JSDoc.
- `withArchitecture`, `withModularity`, and `DABAY6_ARCHITECTURE_LAYERS` are named
  exports from `src/index.ts`.
- A dedicated **Architectural boundaries** section is added to the README
  documenting both factories, the `LayerSpec` sugar, the standard graph, the
  plain-TS element table, and the `types`/`typings` rules — with copy-paste
  examples.

## Testing

- **Generator unit tests:** a given `layers` spec (and the fixed modularity spec)
  compiles to the expected `boundaries/elements` + `element-types` + `no-private`
  structures (element order, capture rules, default-disallow, sugar expansion).
- **Behavior tests:** run the real `ESLint` class over fixture source trees
  (mirroring the existing `typescript.test.ts` fixture approach) and assert:
  - cross-folder import of another folder's internals errors; import of its
    public root passes;
  - a feature importing another feature errors; a feature importing its own
    sub-folder / sibling top-level file passes;
  - a component root importing its own internals passes; an outside layer
    importing component internals errors;
  - `context→hooks→store→global` allowed directions pass and the reverse errors;
  - `types` importing a non-`types` module errors; everyone importing `types`
    passes; importing anything from `typings` errors.

## Rejected alternatives

- **Custom `dabay6/` boundary rule** (reimplement element classification + import
  checking): rebuilds a mature plugin (resolvers, capture semantics,
  private/uncle logic) — large surface, high bug risk, no benefit over wrapping.
- **Thin plugin passthrough** (bundle + register only): solves the
  "`overrides` can't register a plugin" gap but not the friendliness goal.
- **Ordered-tiers DSL** (list layers top→bottom, each imports all below):
  compact for clean hierarchies but the real graph is not linear
  (component must not import feature though they share a tier; context/hooks/store
  is a sub-ordering), so it needs enough overrides to erode the simplicity.

## Interactions with other work

- **`dabay6/dts-in-typings`** (existing): complements `withModularity`'s `typings`
  element — one governs `.d.ts` placement, the other governs importability.
- **`overrides` option** (v3.1.0): a consumer can still layer rule-severity
  tweaks after the boundaries block via `overrides` / a trailing block.
- **Phase 2 monorepo boundaries** (#29 follow-up): will reuse the same generator
  and naming family (`withMonorepoBoundaries`).

## Implementation risks to verify

- `eslint-plugin-boundaries` **first-match** element classification (drives the
  `types`/`typings`-before-`module` ordering requirement).
- `boundaries/root-path` anchoring when ESLint runs from a monorepo root.
- Capture-variable interpolation syntax (`${from.name}`) and whether same-element
  imports require an explicit self-allow (the consumer monorepo's `from global allow [global]`
  suggests they do).

## Acceptance

- Both factories, the `LayerSpec` sugar, the standard graph, and the plain-TS
  `types`/`typings` model are captured.
- Rejected alternatives and cross-work interactions are recorded.
- An implementation plan follows (via the writing-plans skill).
