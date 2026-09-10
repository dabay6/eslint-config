# Architectural Boundaries Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `withArchitecture` (React-app layered import graph) and `withModularity` (plain-TS folder public-API encapsulation) as friendly, typed factories over `eslint-plugin-boundaries`.

**Architecture:** A low-level `boundariesBlock` helper assembles the plugin's flat-config block (plugin registration + `settings` + `element-types`/`no-private` rules). `withArchitecture` compiles a friendly `LayerSpec` graph into that block via an internal generator; `withModularity` feeds the helper a fixed element/rule set. Both are consumed as an appended block spread after a preset.

**Tech Stack:** TypeScript, ESLint flat config, `eslint-plugin-boundaries`, `typescript-eslint`, Vitest, tsup.

> **⚠️ Execution update (2026-07-07, from Task 2):** `eslint-plugin-boundaries` v6 **deprecates** the legacy API this plan's code blocks were drafted against (`boundaries/element-types`, the `no-private` rule, array selectors, and `${...}` templates all emit warnings on every lint run). We pin **v6.0.2** and emit the **warning-free modern shape** instead — the pinned reference is `__tests__/boundaries-characterization.test.ts`:
> - rule: **`boundaries/dependencies`** (not `element-types`)
> - rule options: `{ default: 'disallow', rules: [{ from: [{ type }], allow: [{ to: { type, captured?: { key: '{{ from.captured.key }}' } } }] }] }`
> - templates: **`{{ from.captured.<key> }}`** (double-brace), not `${...}`
> - element descriptors: `{ type, pattern, mode: 'file', capture }`
> - **`no-private` is deferred** — outside layers already cannot reach `*-internal` elements via the dependencies encapsulation, so the "must import via index" refinement moves to the v7 migration follow-up.
>
> The `boundariesBlock` helper (Task 3), the generator (Task 4), and `withModularity` (Task 6) below emit this modern shape; where their code blocks show the legacy shape, follow the characterization test instead. The public API (`LayerSpec`, `withArchitecture`, `withModularity`) is unchanged.

## Global Constraints

- **Authoritative design:** `docs/specs/2026-07-07-architectural-boundaries-design.md`.
- **Known-good reference config** (model the emitted plugin shape on this working file): `F:\dabay6direct\datastream\clients\apps\datastream\eslint.config.mjs` (the `ELEMENTS` array + `boundaries/element-types` + `boundaries/no-private` block).
- All new options optional except `rootDir`; defaults preserve zero extra config.
- **dabay6 repo rules apply to `src/`:** every top-level `type`/`interface` lives in its own `*.type.ts` file (one per file); import upward with the `@/` alias, never `../`; every exported function/const and every option field carries a JSDoc block; follow the `tseslint.config()` idiom incl. the standing `// eslint-disable-next-line @typescript-eslint/no-deprecated` comment above each `tseslint.config(` call.
- **Value object literals are fine; inline object *type* literals are not** — `no-inline-object-type` flags object type literals in annotations/returns. Do not annotate helper return types with inline object types; let TypeScript infer them. Named option types go in `*.type.ts`.
- **`configs.*` getters return a fresh array per access** — these factories return fresh arrays per call (they build via `tseslint.config()` each call).
- **Capture-interpolation strings are literals:** write `'${from.name}'` with single quotes so the `${…}` reaches the plugin verbatim (it is the plugin's own template syntax, not JS interpolation). Only use a JS template literal when injecting a layer name, e.g. `` `${'$'}{from.${name}}` `` → the string `${from.feature}`.
- **Verify commands (repo root):** `npm run build`, `npm run typecheck`, `npm test`, `npm run lint`. `eslint .` lints the repo against the built `dist/index.js`, so run `npm run build` before `npm run lint` when a `src` change affects the config the repo lints itself with.
- **Conventional commits**, commit-msg hook active: `feat(config): …`, `test: …`, `docs(config): …`. **Body lines must be ≤ 100 characters.** Do not put GraphQL-style tokens in messages (cspell gate).
- Base this work on `main` (v3.1.0+).

---

## Task 1: Add the `eslint-plugin-boundaries` dependency

**Files:**
- Modify: `package.json`
- Create (if needed): `src/typings/eslint-plugin-boundaries.d.ts`

**Interfaces:**
- Produces: an importable `boundaries` default export usable in `plugins: { boundaries }`.

- [ ] **Step 1: Install the plugin as a runtime dependency**

Run: `npm install eslint-plugin-boundaries@^5`
Expected: `package.json` `dependencies` gains `eslint-plugin-boundaries`, lockfile updates.
(If v5 is not published for ESLint 10, install the latest that lists `eslint@>=9` in its peer range; note the resolved version in the commit body.)

- [ ] **Step 2: Verify it imports and typechecks**

Add a temporary probe to confirm the import resolves, then run typecheck:

Run: `node -e "import('eslint-plugin-boundaries').then(m => console.log(!!m.default))"`
Expected: prints `true`.

Run: `npm run typecheck`
Expected: PASS. If tsc reports "Could not find a declaration file for module 'eslint-plugin-boundaries'", create `src/typings/eslint-plugin-boundaries.d.ts`:

```ts
declare module 'eslint-plugin-boundaries' {
  import type { ESLint } from 'eslint';

  const plugin: ESLint.Plugin;

  export default plugin;
}
```

Run `npm run typecheck` again. Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json src/typings/eslint-plugin-boundaries.d.ts
git commit -m "build(config): add eslint-plugin-boundaries dependency"
```

---

## Task 2: Characterize the plugin config against a fixture (pins mode/capture/root-path)

This de-risks the whole feature: it proves the exact `boundaries/elements` shape (mode, capture, root-path) that produces the desired allow/deny behavior, so the generator (Task 4) emits a proven shape rather than a guess. Model the config on the known-good datastream reference.

**Files:**
- Create fixtures under `__tests__/fixtures/arch-app/`
- Test: `__tests__/boundaries-characterization.test.ts`

**Interfaces:**
- Produces: a validated, documented element/rule shape (mode + capture conventions) reused by Tasks 3–6.

- [ ] **Step 1: Create a minimal fixture source tree**

Create these files (contents are minimal but must import across elements):

`__tests__/fixtures/arch-app/tsconfig.json`
```json
{ "compilerOptions": { "strict": true, "module": "NodeNext", "moduleResolution": "NodeNext", "allowImportingTsExtensions": true, "noEmit": true }, "include": ["src"] }
```

`__tests__/fixtures/arch-app/src/global/util.ts`
```ts
export const noop = () => { return undefined; };
```

`__tests__/fixtures/arch-app/src/features/reports/report.tsx`
```ts
// Allowed: feature -> global
import { noop } from '../../global/util.ts';

export const report = () => { return noop(); };
```

`__tests__/fixtures/arch-app/src/features/reports/hooks/use-report.ts`
```ts
// Allowed: feature-internal -> own feature root
import { report } from '../report.tsx';

export const useReport = () => { return report(); };
```

`__tests__/fixtures/arch-app/src/features/calendar/calendar.tsx`
```ts
// DISALLOWED: feature 'calendar' -> another feature 'reports'
import { report } from '../reports/report.tsx';

export const calendar = () => { return report(); };
```

- [ ] **Step 2: Write the characterization test**

`__tests__/boundaries-characterization.test.ts`:
```ts
import boundaries from 'eslint-plugin-boundaries';
import { ESLint } from 'eslint';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const ROOT = fileURLToPath(new URL('./fixtures/arch-app', import.meta.url));

// Hand-authored config modeled on the datastream reference. This is the shape
// the generator (Task 4) must emit.
const boundariesConfig = {
  name: 'dabay6/architecture',
  plugins: { boundaries: boundaries as unknown as ESLint.Plugin },
  settings: {
    'boundaries/elements': [
      { type: 'global', pattern: ['src/global/**'], mode: 'full' },
      { type: 'feature', pattern: ['src/features/(*)/*'], mode: 'full', capture: ['name'] },
      { type: 'feature-internal', pattern: ['src/features/(*)/(*)/**'], mode: 'full', capture: ['feature', 'folder'] },
    ],
    'boundaries/root-path': resolve(ROOT),
    'boundaries/ignore': [],
  },
  rules: {
    'boundaries/element-types': [
      'error',
      {
        default: 'disallow',
        rules: [
          { from: ['global'], allow: ['global'] },
          { from: ['feature'], allow: ['global', ['feature', { name: '${from.name}' }], ['feature-internal', { feature: '${from.name}' }]] },
          { from: ['feature-internal'], allow: ['global', ['feature', { name: '${from.feature}' }], ['feature-internal', { feature: '${from.feature}' }]] },
        ],
      },
    ],
    'boundaries/no-private': ['error', { allowUncles: true }],
  },
};

const lintFile = async (relPath: string) => {
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfig: [boundariesConfig] as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const [result] = await eslint.lintFiles([relPath]);

  return result.messages.filter((m) => { return m.ruleId === 'boundaries/element-types' });
};

describe('eslint-plugin-boundaries characterization', () => {
  test('allows feature -> global and feature-internal -> own feature root', async () => {
    expect(await lintFile('src/features/reports/report.tsx')).toEqual([]);
    expect(await lintFile('src/features/reports/hooks/use-report.ts')).toEqual([]);
  });

  test('disallows feature -> another feature', async () => {
    const errors = await lintFile('src/features/calendar/calendar.tsx');

    expect(errors.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 3: Run and adjust until green**

Run: `npm test -- boundaries-characterization`
Expected: PASS. If the "allowed" cases report violations or the "disallowed" case does not, adjust `mode` (`'full'` → try omitting it, or `'file'`) and the `capture`/pattern shape against the datastream reference until behavior matches. **Record the working `mode` value in the test file as a comment** — Tasks 4–6 must emit the same `mode`.

- [ ] **Step 4: Commit**

```bash
git add __tests__/fixtures/arch-app __tests__/boundaries-characterization.test.ts
git commit -m "test(config): characterize eslint-plugin-boundaries element matching"
```

---

## Task 3: `boundariesBlock` shared helper

**Files:**
- Create: `src/boundaries-block.ts`
- Create: `src/types/boundaries-block-options.type.ts`
- Test: `__tests__/boundaries-block.test.ts`

**Interfaces:**
- Consumes: `boundaries` (Task 1); the working `mode` value (Task 2).
- Produces: `boundariesBlock(options: BoundariesBlockOptions) => ConfigArray` — a one-block flat-config array registering the plugin, emitting `settings` (`boundaries/elements`, `boundaries/root-path`, `boundaries/ignore`) and `rules` (`boundaries/element-types` default-disallow + `boundaries/no-private` allowUncles). `BoundariesBlockOptions = { name: string; rootDir: string; ignore: string[]; elements: unknown[]; rules: unknown[] }`.

- [ ] **Step 1: Write the option type**

`src/types/boundaries-block-options.type.ts`:
```ts
/** Inputs for {@link boundariesBlock}: a pre-built element list + element-types rule list. */
export type BoundariesBlockOptions = {
  /** Config block name, e.g. `'dabay6/architecture'`. */
  name: string;
  /** Anchors `boundaries/root-path` (absolute). */
  rootDir: string;
  /** Import patterns treated as external. */
  ignore: string[];
  /** `boundaries/elements` settings value. */
  elements: unknown[];
  /** `boundaries/element-types` `rules` array value. */
  rules: unknown[];
};
```

- [ ] **Step 2: Write the failing test**

`__tests__/boundaries-block.test.ts`:
```ts
import { describe, expect, test } from 'vitest';

import { boundariesBlock } from '@/boundaries-block.ts';

describe('boundariesBlock', () => {
  test('assembles a single boundaries block with plugin, settings, and rules', () => {
    const cfg = boundariesBlock({
      name: 'dabay6/test',
      rootDir: '/abs/root',
      ignore: ['@scope/**'],
      elements: [{ type: 'global', pattern: ['src/global/**'] }],
      rules: [{ from: ['global'], allow: ['global'] }],
    });
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block).toBeDefined();
    expect(block!.plugins?.boundaries).toBeDefined();
    expect(block!.settings!['boundaries/root-path']).toBe('/abs/root');
    expect(block!.settings!['boundaries/ignore']).toEqual(['@scope/**']);
    expect(block!.settings!['boundaries/elements']).toHaveLength(1);

    const elementTypes = block!.rules!['boundaries/element-types'] as ['error', { default: string; rules: unknown[] }];

    expect(elementTypes[0]).toBe('error');
    expect(elementTypes[1].default).toBe('disallow');
    expect(elementTypes[1].rules).toHaveLength(1);
    expect(block!.rules!['boundaries/no-private']).toEqual(['error', { allowUncles: true }]);
  });
});
```

- [ ] **Step 3: Run to verify it fails**

Run: `npm test -- boundaries-block`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement**

`src/boundaries-block.ts`:
```ts
import boundaries from 'eslint-plugin-boundaries';
import type { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';

import type { BoundariesBlockOptions } from '@/types/boundaries-block-options.type.ts';

/**
 * Assemble the single `eslint-plugin-boundaries` flat-config block shared by
 * {@link withArchitecture} and {@link withModularity}: registers the plugin,
 * emits the `boundaries/*` settings, and wires `element-types` (default-disallow)
 * plus `no-private` (allowUncles).
 *
 * @param options - Block name, root dir, ignore patterns, and pre-built elements/rules.
 * @returns A typescript-eslint flat-config array containing one block.
 */
export const boundariesBlock = ({ name, rootDir, ignore, elements, rules }: BoundariesBlockOptions) => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    name,
    plugins: { boundaries: boundaries as unknown as ESLint.Plugin },
    rules: {
      'boundaries/element-types': ['error', { default: 'disallow', rules }],
      'boundaries/no-private': ['error', { allowUncles: true }],
    },
    settings: {
      'boundaries/elements': elements,
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootDir,
    },
  });
};
```

- [ ] **Step 5: Verify**

Run: `npm test -- boundaries-block && npm run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/boundaries-block.ts src/types/boundaries-block-options.type.ts __tests__/boundaries-block.test.ts
git commit -m "feat(config): add boundariesBlock helper for eslint-plugin-boundaries"
```

---

## Task 4: Architecture graph generator + `LayerSpec` + `withArchitecture` + `DABAY6_ARCHITECTURE_LAYERS`

**Files:**
- Create: `src/architecture.ts`
- Create: `src/types/layer-spec.type.ts`
- Create: `src/types/with-architecture-options.type.ts`
- Test: `__tests__/architecture.test.ts`

**Interfaces:**
- Consumes: `boundariesBlock` (Task 3); the working `mode` from Task 2.
- Produces:
  - `LayerSpec = { path: string | string[]; canImport?: string[]; siblings?: boolean; encapsulated?: boolean }`
  - `DABAY6_ARCHITECTURE_LAYERS: Record<string, LayerSpec>`
  - `withArchitecture(options: WithArchitectureOptions) => ConfigArray`
  - `WithArchitectureOptions = { rootDir: string; src?: string; layers?: Record<string, LayerSpec>; ignore?: string[] }`

- [ ] **Step 1: Write the types**

`src/types/layer-spec.type.ts`:
```ts
/** One layer in a {@link withArchitecture} graph. */
export type LayerSpec = {
  /** micromatch pattern(s) under `src`; capture groups `(*)` allowed. */
  path: string | string[];
  /** Layer names whose PUBLIC ROOT this layer may import. List a layer's own name to allow importing any peer's root. */
  canImport?: string[];
  /** Same-capture top-level files may import each other (for isolated layers that omit themselves from `canImport`). */
  siblings?: boolean;
  /** Generate a `<layer>-internal` element: root <-> its own internals; outsiders cannot reach internals. Requires a `<dir>/(*)/*` path. */
  encapsulated?: boolean;
};
```

`src/types/with-architecture-options.type.ts`:
```ts
import type { LayerSpec } from '@/types/layer-spec.type.ts';

/** Options for {@link withArchitecture}. */
export type WithArchitectureOptions = {
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /** The layer graph. Defaults to `DABAY6_ARCHITECTURE_LAYERS`. */
  layers?: Record<string, LayerSpec>;
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
};
```

- [ ] **Step 2: Write the failing test**

`__tests__/architecture.test.ts` (structure/unit tests first):
```ts
import { describe, expect, test } from 'vitest';

import { DABAY6_ARCHITECTURE_LAYERS, withArchitecture } from '@/architecture.ts';

const block = (cfg: ReturnType<typeof withArchitecture>) => {
  return cfg.find((c) => { return c.name === 'dabay6/architecture' })!;
};
const elements = (cfg: ReturnType<typeof withArchitecture>) => {
  return block(cfg).settings!['boundaries/elements'] as Array<{ type: string; pattern: string[]; capture?: string[] }>;
};
const rules = (cfg: ReturnType<typeof withArchitecture>) => {
  return (block(cfg).rules!['boundaries/element-types'] as ['error', { rules: Array<{ from: string[]; allow: unknown[] }> }])[1].rules;
};

describe('withArchitecture generator', () => {
  test('prefixes layer paths with src and captures folder name', () => {
    const cfg = withArchitecture({ rootDir: '/r', layers: { feature: { path: 'features/(*)/*' } } });
    const feature = elements(cfg).find((e) => { return e.type === 'feature' })!;

    expect(feature.pattern).toEqual(['src/features/(*)/*']);
    expect(feature.capture).toEqual(['name']);
  });

  test('encapsulated adds a <layer>-internal element and root<->internal rules', () => {
    const cfg = withArchitecture({ rootDir: '/r', layers: { feature: { path: 'features/(*)/*', encapsulated: true, canImport: ['global'] } } });
    const internal = elements(cfg).find((e) => { return e.type === 'feature-internal' })!;

    expect(internal.pattern).toEqual(['src/features/(*)/(*)/**']);
    expect(internal.capture).toEqual(['feature', 'folder']);

    const fromFeature = rules(cfg).find((r) => { return r.from[0] === 'feature' })!;

    expect(fromFeature.allow).toContainEqual(['feature-internal', { feature: '${from.name}' }]);

    const fromInternal = rules(cfg).find((r) => { return r.from[0] === 'feature-internal' })!;

    expect(fromInternal.allow).toContainEqual(['feature', { name: '${from.feature}' }]);
  });

  test('siblings adds a same-name self-allow', () => {
    const cfg = withArchitecture({ rootDir: '/r', layers: { feature: { path: 'features/(*)/*', siblings: true } } });
    const fromFeature = rules(cfg).find((r) => { return r.from[0] === 'feature' })!;

    expect(fromFeature.allow).toContainEqual(['feature', { name: '${from.name}' }]);
  });

  test('DABAY6_ARCHITECTURE_LAYERS covers the standard React layers', () => {
    expect(Object.keys(DABAY6_ARCHITECTURE_LAYERS).sort()).toEqual(
      ['app', 'component', 'context', 'feature', 'global', 'hooks', 'store'].sort()
    );
  });

  test('defaults layers to DABAY6_ARCHITECTURE_LAYERS', () => {
    const cfg = withArchitecture({ rootDir: '/r' });

    expect(elements(cfg).some((e) => { return e.type === 'feature' })).toBe(true);
  });
});
```

- [ ] **Step 3: Run to verify it fails**

Run: `npm test -- architecture`
Expected: FAIL — module not found.

- [ ] **Step 4: Implement**

`src/architecture.ts` (use the `mode` proven in Task 2 — shown here as `'full'`; change if Task 2 found otherwise):
```ts
import { boundariesBlock } from '@/boundaries-block.ts';
import type { LayerSpec } from '@/types/layer-spec.type.ts';
import type { WithArchitectureOptions } from '@/types/with-architecture-options.type.ts';

/** The standard dabay6 React-app layer graph (see the architectural-boundaries design). */
export const DABAY6_ARCHITECTURE_LAYERS: Record<string, LayerSpec> = {
  app: { path: 'app/**', canImport: ['feature', 'component', 'context', 'hooks', 'store', 'global'] },
  component: { path: 'components/(*)/*', encapsulated: true, canImport: ['component', 'context', 'hooks', 'store', 'global'] },
  context: { path: 'context/**', canImport: ['hooks', 'store', 'global'] },
  feature: { path: 'features/(*)/*', siblings: true, encapsulated: true, canImport: ['component', 'context', 'hooks', 'store', 'global'] },
  global: { path: ['common/**', 'constants/**', 'types/**', 'utilities/**'], canImport: ['global'] },
  hooks: { path: 'hooks/**', canImport: ['store', 'global'] },
  store: { path: 'store/**', canImport: ['global'] },
};

/**
 * Compile a friendly layer graph into eslint-plugin-boundaries `elements` +
 * `element-types` rules. Internal — exercised through {@link withArchitecture}.
 */
const buildGraph = (layers: Record<string, LayerSpec>, src: string) => {
  const prefix = (pattern: string) => { return `${src}/${pattern}`; };
  const elements: unknown[] = [];
  const rules: unknown[] = [];

  for (const [name, spec] of Object.entries(layers)) {
    const paths = Array.isArray(spec.path) ? spec.path : [spec.path];
    const hasCapture = paths.some((pattern) => { return pattern.includes('(*)'); });

    elements.push({
      type: name,
      pattern: paths.map(prefix),
      mode: 'full',
      ...(hasCapture ? { capture: ['name'] } : {}),
    });

    const allow: unknown[] = [...(spec.canImport ?? [])];

    if (spec.siblings) {
      allow.push([name, { name: '${from.name}' }]);
    }

    if (spec.encapsulated) {
      const internal = `${name}-internal`;
      const ownName = `${'$'}{from.${name}}`;

      elements.push({
        type: internal,
        pattern: paths.map((pattern) => { return prefix(pattern.replace(/\/\*$/, '/(*)/**')); }),
        mode: 'full',
        capture: [name, 'folder'],
      });
      allow.push([internal, { [name]: '${from.name}' }]);
      rules.push({
        from: [internal],
        allow: [...(spec.canImport ?? []), [name, { name: ownName }], [internal, { [name]: ownName }]],
      });
    }

    rules.push({ from: [name], allow });
  }

  return { elements, rules };
};

/**
 * Enforce a layered architectural import graph for a React app, wrapping
 * eslint-plugin-boundaries. Spread after a preset:
 *
 *   export default [...withReact({ tsconfigRootDir: import.meta.dirname }),
 *                   ...withArchitecture({ rootDir: import.meta.dirname })];
 *
 * @param options - Root dir, optional src root, layer graph (default {@link DABAY6_ARCHITECTURE_LAYERS}), and ignore patterns.
 * @returns A typescript-eslint flat-config array.
 */
export const withArchitecture = ({ rootDir, src = 'src', layers = DABAY6_ARCHITECTURE_LAYERS, ignore = [] }: WithArchitectureOptions) => {
  const { elements, rules } = buildGraph(layers, src);

  return boundariesBlock({ name: 'dabay6/architecture', rootDir, ignore, elements, rules });
};
```

- [ ] **Step 5: Verify**

Run: `npm test -- architecture && npm run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/architecture.ts src/types/layer-spec.type.ts src/types/with-architecture-options.type.ts __tests__/architecture.test.ts
git commit -m "feat(config): add withArchitecture and the dabay6 layer graph"
```

---

## Task 5: `withArchitecture` behavior tests (real ESLint on a fixture)

**Files:**
- Reuse/extend fixtures under `__tests__/fixtures/arch-app/src/`
- Test: `__tests__/architecture-behavior.test.ts`

**Interfaces:**
- Consumes: `withArchitecture` (Task 4).

- [ ] **Step 1: Add fixture files exercising the standard graph**

Add to `__tests__/fixtures/arch-app/src/`:

`components/card/card.tsx`
```ts
export const card = () => { return 'card'; };
```
`components/card/parts/body.tsx`
```ts
// component-internal -> own component root (allowed)
import { card } from '../card.tsx';

export const body = () => { return card(); };
```
`store/app.store.ts`
```ts
export const store = { count: 0 };
```
`hooks/use-count.ts`
```ts
// hooks -> store (allowed)
import { store } from '../store/app.store.ts';

export const useCount = () => { return store.count; };
```
`store/bad.store.ts`
```ts
// DISALLOWED: store -> hooks
import { useCount } from '../hooks/use-count.ts';

export const bad = () => { return useCount(); };
```
`app/main.tsx`
```ts
// app -> feature/component (allowed)
import { card } from '../components/card/card.tsx';

export const main = () => { return card(); };
```
`app/bad-internal.tsx`
```ts
// DISALLOWED: app -> component-internal
import { body } from '../components/card/parts/body.tsx';

export const badInternal = () => { return body(); };
```

- [ ] **Step 2: Write the behavior test**

`__tests__/architecture-behavior.test.ts`:
```ts
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withArchitecture } from '@/architecture.ts';

const ROOT = fileURLToPath(new URL('./fixtures/arch-app', import.meta.url));

const boundaryErrors = async (relPath: string) => {
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfig: withArchitecture({ rootDir: ROOT }) as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const [result] = await eslint.lintFiles([relPath]);

  return result.messages.filter((m) => { return m.ruleId === 'boundaries/element-types' });
};

describe('withArchitecture behavior', () => {
  test('allows valid directions', async () => {
    expect(await boundaryErrors('src/hooks/use-count.ts')).toEqual([]);
    expect(await boundaryErrors('src/components/card/parts/body.tsx')).toEqual([]);
    expect(await boundaryErrors('src/app/main.tsx')).toEqual([]);
  });

  test('disallows store -> hooks (cycle direction)', async () => {
    expect((await boundaryErrors('src/store/bad.store.ts')).length).toBeGreaterThan(0);
  });

  test('disallows app -> component-internal (encapsulation)', async () => {
    expect((await boundaryErrors('src/app/bad-internal.tsx')).length).toBeGreaterThan(0);
  });

  test('disallows feature -> another feature (isolation)', async () => {
    expect((await boundaryErrors('src/features/calendar/calendar.tsx')).length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 3: Run to verify**

Run: `npm test -- architecture-behavior`
Expected: PASS. If a valid direction reports an error or a disallowed one passes, reconcile the generator/`mode` against the Task 2 reference until green.

- [ ] **Step 4: Commit**

```bash
git add __tests__/fixtures/arch-app __tests__/architecture-behavior.test.ts
git commit -m "test(config): behavior tests for withArchitecture on a fixture"
```

---

## Task 6: `withModularity` + behavior tests

**Files:**
- Create: `src/modularity.ts`
- Create: `src/types/with-modularity-options.type.ts`
- Create fixtures under `__tests__/fixtures/mod-pkg/src/`
- Test: `__tests__/modularity.test.ts`

**Interfaces:**
- Consumes: `boundariesBlock` (Task 3); the working `mode` from Task 2.
- Produces: `withModularity(options: WithModularityOptions) => ConfigArray`; `WithModularityOptions = { rootDir: string; src?: string; ignore?: string[] }`.

- [ ] **Step 1: Write the option type**

`src/types/with-modularity-options.type.ts`:
```ts
/** Options for {@link withModularity}. */
export type WithModularityOptions = {
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
};
```

- [ ] **Step 2: Write the failing tests (unit + behavior)**

`__tests__/modularity.test.ts`:
```ts
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withModularity } from '@/modularity.ts';

const ROOT = fileURLToPath(new URL('./fixtures/mod-pkg', import.meta.url));

describe('withModularity structure', () => {
  test('orders types/typings elements before the generic module patterns', () => {
    const cfg = withModularity({ rootDir: '/r' });
    const block = cfg.find((c) => { return c.name === 'dabay6/modularity' })!;
    const els = block.settings!['boundaries/elements'] as Array<{ type: string }>;
    const order = els.map((e) => { return e.type });

    expect(order.indexOf('typings')).toBeLessThan(order.indexOf('module'));
    expect(order.indexOf('types')).toBeLessThan(order.indexOf('module'));
    expect(order.indexOf('types-internal')).toBeLessThan(order.indexOf('module'));
  });
});

const boundaryErrors = async (relPath: string) => {
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfig: withModularity({ rootDir: ROOT }) as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const [result] = await eslint.lintFiles([relPath]);

  return result.messages.filter((m) => { return m.ruleId === 'boundaries/element-types' });
};

describe('withModularity behavior', () => {
  test('allows importing another folder public root and shared types', async () => {
    expect(await boundaryErrors('src/orders/orders.ts')).toEqual([]);
  });

  test('disallows importing another folder internals', async () => {
    expect((await boundaryErrors('src/orders/bad.ts')).length).toBeGreaterThan(0);
  });

  test('allows types -> types-internal but disallows types -> a module', async () => {
    expect(await boundaryErrors('src/types/order.type.ts')).toEqual([]);
    expect((await boundaryErrors('src/types/bad.type.ts')).length).toBeGreaterThan(0);
  });

  test('disallows importing from typings', async () => {
    expect((await boundaryErrors('src/orders/uses-typings.ts')).length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 3: Create fixtures**

`__tests__/fixtures/mod-pkg/tsconfig.json` (same as arch-app's).
`src/billing/billing.ts`: `export const rate = 1;`
`src/billing/internal/calc.ts`: `export const calc = () => { return 1; };`
`src/types/order.type.ts`:
```ts
// types -> types-internal (allowed)
import type { Id } from './ids/id.type.ts';

export type Order = { id: Id };
```
`src/types/ids/id.type.ts`: `export type Id = string;`
`src/types/bad.type.ts`:
```ts
// DISALLOWED: types -> a module
import { rate } from '../billing/billing.ts';

export type Bad = typeof rate;
```
`src/typings/global.d.ts`: `declare const __X: number;`
`src/orders/orders.ts`:
```ts
// module -> another module root (allowed) + shared types (allowed)
import { rate } from '../billing/billing.ts';
import type { Order } from '../types/order.type.ts';

export const orders: Order[] = [];
export const total = rate;
```
`src/orders/bad.ts`:
```ts
// DISALLOWED: module -> another module internals
import { calc } from '../billing/internal/calc.ts';

export const bad = calc();
```
`src/orders/uses-typings.ts`:
```ts
// DISALLOWED: importing from typings
import '../typings/global.d.ts';

export const x = 1;
```

- [ ] **Step 4: Run to verify tests fail**

Run: `npm test -- modularity`
Expected: FAIL — module not found.

- [ ] **Step 5: Implement**

`src/modularity.ts` (use the Task 2 `mode`):
```ts
import { boundariesBlock } from '@/boundaries-block.ts';
import type { WithModularityOptions } from '@/types/with-modularity-options.type.ts';

/**
 * Enforce public-API folder encapsulation for a plain-TS project, wrapping
 * eslint-plugin-boundaries. Every top-level `src` folder is a module whose
 * public root is importable while its sub-folders stay private; `src/types` is a
 * self-contained shared-type island (imports only itself, importable by all) and
 * `src/typings` holds ambient globals importable by no one. Spread after a preset:
 *
 *   export default [...withTypescript({ tsconfigRootDir: import.meta.dirname }),
 *                   ...withModularity({ rootDir: import.meta.dirname })];
 *
 * @param options - Root dir, optional src root, and ignore patterns.
 * @returns A typescript-eslint flat-config array.
 */
export const withModularity = ({ rootDir, src = 'src', ignore = [] }: WithModularityOptions) => {
  // Order matters: types/typings must precede the generic module patterns so
  // src/types and src/typings are not classified as generic modules (first match wins).
  const elements = [
    { type: 'typings', pattern: [`${src}/typings/**`], mode: 'full' },
    { type: 'types', pattern: [`${src}/types/*`], mode: 'full' },
    { type: 'types-internal', pattern: [`${src}/types/(*)/**`], mode: 'full', capture: ['folder'] },
    { type: 'module', pattern: [`${src}/(*)/*`], mode: 'full', capture: ['name'] },
    { type: 'module-internal', pattern: [`${src}/(*)/(*)/**`], mode: 'full', capture: ['name', 'folder'] },
  ];

  const rules = [
    { from: ['types'], allow: ['types', 'types-internal'] },
    { from: ['types-internal'], allow: ['types', 'types-internal'] },
    { from: ['typings'], allow: ['module', 'types'] },
    { from: ['module'], allow: ['module', 'types', ['module-internal', { name: '${from.name}' }]] },
    { from: ['module-internal'], allow: ['module', 'types', ['module-internal', { name: '${from.name}' }]] },
  ];

  return boundariesBlock({ name: 'dabay6/modularity', rootDir, ignore, elements, rules });
};
```

- [ ] **Step 6: Verify**

Run: `npm test -- modularity && npm run typecheck`
Expected: PASS. Reconcile `mode`/ordering against Task 2 if any behavior case is wrong.

- [ ] **Step 7: Commit**

```bash
git add src/modularity.ts src/types/with-modularity-options.type.ts __tests__/fixtures/mod-pkg __tests__/modularity.test.ts
git commit -m "feat(config): add withModularity folder-encapsulation factory"
```

---

## Task 7: Export the new API from `index.ts`

**Files:**
- Modify: `src/index.ts`
- Test: `__tests__/index.test.ts`

**Interfaces:**
- Produces: named exports `withArchitecture`, `withModularity`, `DABAY6_ARCHITECTURE_LAYERS`, and the `LayerSpec` / `WithArchitectureOptions` / `WithModularityOptions` types.

- [ ] **Step 1: Write the failing test** — add to `__tests__/index.test.ts`:

```ts
  test('exposes the architectural-boundaries factories', async () => {
    const mod = await import('@/index.ts');

    expect(typeof mod.withArchitecture).toBe('function');
    expect(typeof mod.withModularity).toBe('function');
    expect(typeof mod.DABAY6_ARCHITECTURE_LAYERS).toBe('object');
  });
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- index`
Expected: FAIL — undefined exports.

- [ ] **Step 3: Implement** — add to `src/index.ts` (keep import/export groups alphabetically sorted per `perfectionist/sort-imports`):

```ts
export { DABAY6_ARCHITECTURE_LAYERS, withArchitecture } from './architecture.ts';
export { withModularity } from './modularity.ts';
export type { LayerSpec } from './types/layer-spec.type.ts';
export type { WithArchitectureOptions } from './types/with-architecture-options.type.ts';
export type { WithModularityOptions } from './types/with-modularity-options.type.ts';
```

- [ ] **Step 4: Verify**

Run: `npm test -- index && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/index.ts __tests__/index.test.ts
git commit -m "feat(config): export withArchitecture and withModularity"
```

---

## Task 8: README documentation + full gate

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add an "Architectural boundaries" section** to `README.md` (after the "Per-consumer configuration" section) documenting:
  - The two factories, that they wrap `eslint-plugin-boundaries`, and that they are spread after a preset and require `rootDir`.
  - `withArchitecture`: the `LayerSpec` fields (`path`, `canImport`, `siblings`, `encapsulated`) with the sugar semantics; the consumption example; using/extending `DABAY6_ARCHITECTURE_LAYERS`.
  - `withModularity`: the element table (`types` / `types-internal` / `typings` / `module` / `module-internal`) and the plain-TS consumption example.

Use this content:

````markdown
## Architectural boundaries

Enforce architectural import rules by spreading a boundaries block after a preset. Both factories wrap `eslint-plugin-boundaries` and take a `rootDir` (usually `import.meta.dirname`) to anchor path matching when ESLint runs from a monorepo root.

### `withArchitecture` — layered React-app graph

```js
import dabay6, { withReact, withArchitecture, DABAY6_ARCHITECTURE_LAYERS } from '@dabay6/eslint-config';

export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withArchitecture({ rootDir: import.meta.dirname }),
];
```

`layers` defaults to `DABAY6_ARCHITECTURE_LAYERS` (app / feature / component / context / hooks / store / global). Each layer is a `LayerSpec`:

| Field | Meaning |
|-------|---------|
| `path` | micromatch pattern(s) under `src`; capture groups `(*)` allowed |
| `canImport` | layer names whose **public root** this layer may import (list a layer's own name to allow any peer's root) |
| `siblings` | same-capture top-level files may import each other (for isolated layers) |
| `encapsulated` | generate a `<layer>-internal` element: the root and its own internals may reference each other, but outside layers cannot reach the internals |

Pass a custom `layers` map for a non-standard layout, or extend the standard one:

```js
withArchitecture({
  rootDir: import.meta.dirname,
  layers: { ...DABAY6_ARCHITECTURE_LAYERS, widgets: { path: 'widgets/(*)/*', encapsulated: true, canImport: ['global'] } },
});
```

### `withModularity` — plain-TS folder encapsulation

```js
import { withTypescript, withModularity } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withModularity({ rootDir: import.meta.dirname }),
];
```

Every top-level `src` folder is an encapsulated module — its public root (`src/<folder>/*`, incl. `index.ts`) is importable by any folder, but its sub-folders are private to it. Two folders are special:

| Element | Pattern | May import | May be imported by |
|---|---|---|---|
| `types` | `src/types/*` | only `types` | everyone |
| `types-internal` | `src/types/(*)/**` | only `types` | only `types` |
| `typings` | `src/typings/**` | any public root + `types` | no one |
| `module` | `src/(*)/*` | any module root, `types`, own internals | anyone |
| `module-internal` | `src/(*)/(*)/**` | any module root, `types`, own siblings | only its own module |
````

- [ ] **Step 2: Full gate**

Run: `npm run build && npm run typecheck && npm test && npm run lint`
Expected: all green. (`build` before `lint` because the repo lints itself against `dist`.)

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs(config): document withArchitecture and withModularity"
```

---

## Self-Review

**Spec coverage:**
- `withArchitecture` factory + `LayerSpec` DSL + sugar → Task 4. ✓
- `DABAY6_ARCHITECTURE_LAYERS` (standard graph, exported data) → Task 4. ✓
- `withModularity` + `types`/`typings` model + element ordering → Task 6. ✓
- Wrap eslint-plugin-boundaries (dep + block helper) → Tasks 1, 3. ✓
- Behavior verification (real ESLint on fixtures) → Tasks 2, 5, 6. ✓
- Discoverability (named exports + JSDoc) → Tasks 4, 6, 7. ✓
- README docs (hard requirement) → Task 8. ✓
- Implementation risks (first-match ordering, root-path, mode/capture, self-allow) → pinned in Task 2, applied in Tasks 4/6. ✓
- Phase 2 (monorepo) → explicitly out of scope. ✓

**Placeholder scan:** none — every code and test step contains concrete content. The one variable is the plugin `mode` value, which Task 2 pins empirically and Tasks 4/6 reference explicitly (not a placeholder — a de-risked decision point).

**Type/name consistency:** `LayerSpec`, `WithArchitectureOptions`, `WithModularityOptions`, `BoundariesBlockOptions`, `boundariesBlock`, `buildGraph`, `withArchitecture`, `withModularity`, `DABAY6_ARCHITECTURE_LAYERS`, and block names `dabay6/architecture` / `dabay6/modularity` are used consistently across tasks.
