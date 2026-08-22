# @hsp-direct-llc/eslint-config

Shared ESLint flat-config + custom rules for HSP Node projects.

## Usage

### Install

Add a `.npmrc` to your project root to point the `@hsp-direct-llc` scope at the GitHub Packages registry:

```ini
@hsp-direct-llc:registry=https://npm.pkg.github.com
```

You will also need a GitHub personal access token (PAT) or `GH_TOKEN` with the `read:packages` scope set as the `NODE_AUTH_TOKEN` environment variable (or configured in your `~/.npmrc`).

Then install:

```sh
npm i -D @hsp-direct-llc/eslint-config eslint
```

> **ESLint 10 required (v2.0.0+).** This package requires ESLint 10
> (`peerDependencies: "eslint": ">=10 <11"`). ESLint 9 support was dropped in
> v2.0.0 (breaking change). If you are still on ESLint 9, pin
> `@hsp-direct-llc/eslint-config@^1`.

### Preset one-liner (TypeScript projects)

```js
// eslint.config.mjs
import hsp from '@hsp-direct-llc/eslint-config';

export default [...hsp.configs.typescript];
```

### Factory path (non-standard layout / scoped import groups)

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  tsconfigRootDir: import.meta.dirname,
  namedGroups: [{ name: 'myscope', patterns: ['^@myscope/.+'], position: 'internal' }],
});
```

Named groups with `position: 'internal'` sort in the order they appear in the `namedGroups` array — for example, to place an `hsp` cluster before an `enterprise` cluster, list `hsp` before `enterprise`.

### Available presets

| Preset | Description |
|--------|-------------|
| `hsp.configs.base` | JS/TS-agnostic rules (import order, unicorn, stylistic, perfectionist) |
| `hsp.configs.typescript` | Extends `base` with typed TypeScript rules and the HSP custom rules |
| `hsp.configs.react` | Extends `typescript` with React and testing-library rules |
| `hsp.configs.ink` | Extends `typescript` for [Ink](https://github.com/vadimdemedes/ink) (React for the terminal) — shared JSX rules, no HMR/DOM testing |
| `hsp.configs.preact` | Extends `typescript` for [Preact](https://preactjs.com/) — shared JSX rules, DOM testing-library, fast-refresh hygiene |
| `hsp.configs.tailwind` | Adds `eslint-plugin-tailwindcss` (opt-in; keep separate from React) |
| `hsp.configs.zod` | Adds `eslint-plugin-zod` correctness rules; v4 preference/deprecation rules by default (`withZod({ version: 3 })` for Zod v3) |
| `hsp.configs.html` | Opt-in: lints plain `.html` templates and `html` templates (htmx) — attribute order/formatting + fragment-safe HTML correctness |

Use `withReact({ componentLibrary: true })` to disable `react-refresh/only-export-components` for internal component library packages that are not direct HMR entry points.

### Zod schema linting (opt-in)

```js
import hsp, { withZod } from '@hsp-direct-llc/eslint-config';

export default [
  ...hsp.configs.typescript,
  ...hsp.configs.zod,            // Zod v4 (default)
  // ...withZod({ version: 3 }), // for a Zod v3 project
];
```

### JSX presets: React, Ink, Preact

`withReact`, `withInk`, and `withPreact` all share one set of JSX hygiene rules
(the `@stylistic/jsx-*` rules, `hsp/no-jsx-ternary`, and
`perfectionist/sort-jsx-props`), then add framework-specific pieces:

```js
// Ink CLI (React for the terminal): Node env, no react-refresh, no DOM testing-library.
import { withInk } from '@hsp-direct-llc/eslint-config';

export default withInk({ tsconfigRootDir: import.meta.dirname });
```

```js
// Preact app: browser env, DOM testing-library, fast-refresh (Prefresh) hygiene.
import { withPreact } from '@hsp-direct-llc/eslint-config';

export default withPreact({ tsconfigRootDir: import.meta.dirname });
```

- **`withInk`** hoists `react`/`ink` imports and drops the browser-only bits
  (`react-refresh`, testing-library DOM). Ink tests use `ink-testing-library`,
  which has no ESLint plugin, so only the standard test-file exemptions apply.
- **`withPreact`** hoists `preact` imports, wires the framework-agnostic
  testing-library **DOM** rules (not the React set), and keeps
  `react-refresh/only-export-components` (Prefresh uses the same export
  constraint) — disable it for component libraries with
  `withPreact({ componentLibrary: true })`.

### `withHtml` (opt-in, HTML/htmx)

Lints plain `.html` templates and `html` tagged-template literals. Standalone —
spread after your JS/TS preset:

```js
import hsp, { withHtml } from '@hsp-direct-llc/eslint-config';

export default [
  ...hsp.configs.react,
  ...withHtml(),
];
```

Fragment-safe by default: the document-structure rules (`require-doctype`,
`require-lang`, `require-title`) are off so htmx partials lint clean. Enable them on
full-page templates via `pageFiles`:

```js
...withHtml({ pageFiles: ['**/*.page.html'] }),
```

To also lint HTML inside `html` tagged templates in `.ts` files, pass
`templateFiles` (a reduced, structure-safe rule set applies there — one-attribute-
per-line is enforced on `.html` only, not inside template literals):

```js
...withHtml({ templateFiles: ['src/views/**/*.ts'] }),
```

`overrides` merges last (scoped to `**/*.html`). `@html-eslint` owns HTML formatting
on both surfaces — Biome does not touch `.html` or template-literal HTML.

### Appended blocks

Zero-config blocks you spread **after** a preset (flat-config is last-wins) to opt into a fixed adjustment without switching to the factory form. Each is also available as a named export (e.g. `import { disableUnsafe } from '@hsp-direct-llc/eslint-config'`), and each has a factory-option equivalent for factory consumers.

| Block | Spread after a preset to… | Factory equivalent |
|-------|---------------------------|--------------------|
| `hsp.configs.biomeCompat` | disable the `@stylistic/*` rules a formatter (Biome) owns | `formatter: 'biome'` |
| `hsp.configs.disableUnsafe` | turn the `@typescript-eslint/no-unsafe-*` family off | `unsafe: false` |
| `hsp.configs.relaxTests` | turn test-noisy rules (`id-length`, `no-unsafe-*`) off in test files | `testFiles: { off: [...] }` |

See [Per-consumer configuration](#per-consumer-configuration) for the factory options and [Using a formatter (Biome)](#using-a-formatter-biome) for `biomeCompat`. Every `hsp.configs.*` getter returns a **fresh array** on each access, so spreading a block into multiple configs never risks cross-config mutation.

> **Note (v2.0.0):** `eslint-plugin-jest-dom` rules are **not included** in the
> `react` preset. The plugin has no ESLint 10 release (upstream merged support
> Feb 2026 but has not published it). jest-dom rules will be restored in a
> follow-up release once the upstream package ships ESLint 10 support.

## Custom rules

HSP type-hygiene rules (namespaced `hsp/`), enabled by the presets that include them:

| Rule | Wired in | Severity | What it enforces |
|------|----------|----------|------------------|
| `descriptive-generic-name` | `typescript` | error | Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare single letters |
| `dts-in-typings` | `typescript` | error | Ambient `.d.ts` files must live in a `typings/` directory |
| `hook-naming` | `typescript` | error | A `*.hook.ts` filename must not start with the redundant `use` prefix; exported hooks must be `use`-prefixed |
| `named-hook-return-type` | `typescript` | error | A `useX` hook's return type must be a named type, not an inline literal |
| `no-children-prop` | `react` | error | Do not pass `children` as a JSX prop; nest children between the tags instead |
| `no-inline-object-type` | `typescript` | error | No inline object type literals in casts, generic args, type annotations, or nested inside a type/interface body |
| `no-jsx-ternary` | `react` | error | No ternary whose branches are JSX — use a `renderX` function with `if` guards |
| `no-namespace` | `base` | **warn** | Forbid namespace imports (`import * as X`), except type-only `import type * as X` |
| `no-relative-parent-import` | `typescript` | error | Disallow static `../` parent-relative imports; use a configured path alias instead |
| `no-schema-outside-schema-file` | `typescript` | error | A Zod `…Schema` const must live in its own `*.schema.ts` file |
| `no-type-outside-type-file` | `typescript` | error | Any top-level named type or interface must live in a `*.type.ts` file |
| `no-type-suffix-in-name` | `typescript` | error | Type/interface names must not end with the redundant `Type` suffix |
| `one-type-per-type-file` | `typescript` | error | A `*.type.ts` file *exports* at most one type; non-exported helper types are unlimited |
| `props-name-suffix` | `react` | error | In a `*.props.ts` file, exported type/interface names must end in `Props` |
| `require-jsdoc-internal` | `typescript` | **warn** | Non-exported functions/methods, non-exported types, interfaces, and `…Schema` consts, and plain top-level consts/variables must have a JSDoc block comment |
| `require-jsdoc-public` | `typescript` | error | Exported functions, public class methods, exported types/interfaces, and exported `…Schema` consts must have a JSDoc block comment |
| `schema-one-per-file` | `typescript` | error | A `*.schema.ts` file declares at most one `…Schema` |
| `type-file-in-types-folder` | `typescript` | error | A `*.type.ts` file must live under a `types/` folder (any depth) |

### Test-file exemptions

In `**/__tests__/**`, `**/*.test.*`, and `**/*.e2e.*` files the following rules are turned **off** automatically:
`no-inline-object-type`, `no-schema-outside-schema-file`, `no-type-outside-type-file`, `require-jsdoc-public`,
`require-jsdoc-internal` (via the `typescript` preset), and `props-name-suffix` (via the `react` preset).
`no-relative-parent-import`, `no-children-prop`, `hook-naming`, and `type-file-in-types-folder` remain **on** in test files.

### Rule notes

**`no-inline-object-type`** — extended in v3 to cover type annotation positions
(variable types, parameter types, return types) in addition to casts and generic
arguments. Exemptions for `Record<…>`, `Array<…>`, and `Partial<…>` still apply.

**Extended again in v5 (breaking)** to cover object shapes *nested inside* a
type or interface body, reported under a separate `nested` message. Nested
positions are: property, index, method, and call/construct signatures;
mapped-type values; and function-type returns (`type F = () => { a: number }`).
Previously all of these were exempt. So this:

```ts
export type RawIssueRow = {
  assignees: { login: string }[];   // ← now an error
  author: { login: string };        // ← now an error
  labels: { color: string; name: string }[];
};
```

becomes:

```ts
/** One row of the raw issue query result. */
export type RawIssueRow = {
  assignees: Actor[];
  author: Actor;
  labels: Label[];
};

/** A GitHub account referenced by an issue. */
type Actor = { login: string };

/** A label attached to an issue. */
type Label = { color: string; name: string };
```

Note the layout: the exported type comes **first**, helpers after — type aliases
hoist, and `perfectionist/sort-modules` requires exports to precede
non-exports. Helper types need a JSDoc block or `require-jsdoc-internal` warns.

Two things are deliberately *not* reported. A literal that **is** the alias body
has nothing to extract, so `type Rows = { id: string }[]` and inline
discriminated unions (`type Msg = { kind: 'a' } | { kind: 'b' }`) stay legal.
And only the **outermost** literal of a nest is reported — `{ a: { b: number } }`
is one problem, not two; re-run after extracting to catch the inner shape.
`.d.ts` files remain fully exempt.

This rule depends on the v5 `one-type-per-type-file` relax below: without it the
extracted helper would itself be an error.

**`one-type-per-type-file`** — relaxed in v5 (breaking) from "at most one
declaration" to "at most one **exported** declaration". Non-exported helper
types in a `*.type.ts` file are now unlimited, which is what makes the
`no-inline-object-type` extraction above legal. A second `export` is still
reported.

**`no-type-outside-type-file`** — extended in v3 from exported-only to any
top-level named type or interface. Renamed from `no-exported-type-outside-type-file`.
`.d.ts` and `.props.ts` filenames are exempt.

**`no-relative-parent-import`** — new in v3. Flags static `../` parent imports
and re-exports. Dynamic `import('../…')` expressions are intentionally exempt as
a bundler carve-out.

**`require-jsdoc-public` / `require-jsdoc-internal`** — new in v3, extended in
v4. "Documentable" covers: top-level `FunctionDeclaration`, class
`MethodDefinition` of kind `method`/`constructor`, and
`VariableDeclarator`/`PropertyDefinition` whose init is an arrow or function
expression. Getters, setters, object-literal shorthand methods, and function
overload signatures are exempt. As of v4, "documentable" also covers top-level
`TSTypeAliasDeclaration`/`TSInterfaceDeclaration` and top-level `…Schema`
consts: exported types/interfaces/schemas are `require-jsdoc-public` (error),
non-exported ones are `require-jsdoc-internal` (warn). Plain top-level
consts/variables (non-schema, non-function) are always `require-jsdoc-internal`
(warn), regardless of export status. `require-jsdoc-internal` is wired at
`warn` (not `error`) to allow gradual adoption.

**`hsp/no-children-prop`** — new in v4 (React). Flags any JSX attribute named
`children`; nest children between the tags instead of passing them as a prop.

**`hsp/no-schema-outside-schema-file`** — new in v4. A top-level exported
`…Schema` const found in any file that is not `*.schema.ts` is flagged; move it
into its own `*.schema.ts` file. The inverse of `schema-one-per-file`.

**`hsp/type-file-in-types-folder`** — new in v4. A `*.type.ts` file must live
under a `types/` folder at any depth (`types/`, `types/math/`, etc.).

**`hsp/hook-naming`** — new in v4. Active only in `*.hook.ts` files: the
filename stem must not start with the redundant `use` prefix (`useAuth.hook.ts`
→ `auth.hook.ts`), and every top-level exported function or arrow/function
const must be `use`-prefixed. Non-function exports (types, constants) are not
checked.

**`hsp/props-name-suffix`** — new in v4 (React). In a `*.props.ts` file, every
top-level exported `type` or `interface` name must end in `Props`.
Non-exported helper types are out of scope.

**`hsp/no-namespace`** — new in v4.1, replaces the stock `import-x/no-namespace`
in the `base` block (same `warn` severity, same JS+TS scope). Flags a namespace
import (`import * as X`) unless it is type-only (`import type * as X`) — a
type-only namespace import is erased at compile time (no runtime namespace
object), so the rule's tree-shaking rationale doesn't apply to it. This exempts
the `typeof import('x')` idiom (e.g. vitest's
`importOriginal<typeof import('x')>()`) without an `eslint-disable`.

`no-type-suffix-in-name` accepts an `allow` option for names where `Type` is integral:

```js
'hsp/no-type-suffix-in-name': ['error', { allow: ['MimeType', 'ContentType'] }],
```

`descriptive-generic-name` accepts a `pattern` option (default `^T[A-Z][A-Za-z]+$`) and an `allow` option for exact names to exempt. It also offers an opt-in rename suggestion when scope resolution succeeds. Note: the suggested name always targets the default `T`-prefixed convention (e.g. `TData`, `TValue`), even when a custom `pattern` is configured, so a suggestion may not match a non-default `pattern`.

```js
'hsp/descriptive-generic-name': ['error', { allow: ['T'], pattern: '^T[A-Z][A-Za-z]+$' }],
```

### Enforced stock rules

Beyond the custom `hsp/` rules above, the presets turn on these stock rules to enforce hsp-dev-os conventions that don't need a custom rule (not the full stock set — just the convention-enforcing additions worth calling out):

| Rule | Wired in | Severity | Convention |
|------|----------|----------|------------|
| `@typescript-eslint/consistent-type-imports` | `typescript` | error | Type-only imports must use `import type` (autofixable) |
| `@typescript-eslint/naming-convention` | `typescript` | error | Type names and enum members must be PascalCase; variables must be `camelCase`, `PascalCase`, or `UPPER_CASE` (leading underscore allowed; destructured bindings are exempt) |
| `@typescript-eslint/prefer-enum-initializers` | `typescript` | error | Enum members must have explicit initializers |
| `@typescript-eslint/prefer-literal-enum-member` | `typescript` | error | Enum members must be literals (bitwise combinations of literals allowed) |

`@typescript-eslint/naming-convention` — new in v4. `selector: 'typeLike'` covers type aliases, interfaces, classes, and enums; `selector: 'enumMember'` covers enum members; both require `PascalCase`. Plain `variable` bindings allow `camelCase`, `PascalCase` (for components/schemas), or `UPPER_CASE` (for constants), with an optional leading underscore. Destructured variable bindings are exempt from format checking since their name is dictated by the source object/array.

## Using a formatter (Biome)

If your project uses Biome for formatting, disable the
`@stylistic/*` rules the formatter owns so the two tools don't fight over
indentation, quotes, line width, and spacing. Two equivalent ways:

**Preset consumers** — append `biomeCompat` after the preset (flat-config is
last-wins):

```js
import hsp from '@hsp-direct-llc/eslint-config';

export default [
  ...hsp.configs.typescript,
  ...hsp.configs.biomeCompat,
];
```

**Factory consumers** — pass `formatter: 'biome'`:

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({ formatter: 'biome' });
```

Both disable the same set of formatter-owned rules. Rules that are stylistic but
not formatter-owned (`@stylistic/spaced-comment`,
`@stylistic/padding-line-between-statements`,
`@stylistic/lines-between-class-members`, `@stylistic/no-floating-decimal`) stay
enabled.

## Per-consumer configuration

The factories (`withBase` / `withTypescript` / `withReact`) accept typed,
JSDoc'd options so a project can tune the shared config without abandoning the
shared presets. All options are optional and backward-compatible — the defaults
preserve current behavior. The `hsp.configs.*` presets are themselves
discoverable: they autocomplete with their documentation in your editor.

### `overrides` — arbitrary rule-severity changes

The universal, typed escape hatch. A rules map merged as the **final** config
block (`hsp/overrides`), so it wins last (flat-config is last-wins):

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  overrides: {
    'id-length': 'off',
    '@typescript-eslint/no-non-null-assertion': 'warn',
  },
});
```

The factory you call owns the final block, so `overrides` always lands strictly
last — after every other block (including `withReact`'s `componentLibrary`
block).

**Preset (one-liner) consumers** who need a one-off tweak just append a native
flat-config block after the spread (also last-wins), rather than switching to the
factory form:

```js
import hsp from '@hsp-direct-llc/eslint-config';

export default [
  ...hsp.configs.typescript,
  { name: 'my-project/overrides', rules: { 'id-length': 'off' } },
];
```

### `idLength` — tune the `id-length` rule

`exceptions` are concatenated onto the defaults
(`['_', 'a', 'b', 'e', 'g', 'i', 'r']`); `min` overrides the default of `2`:

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  idLength: { exceptions: ['x', 'y', 'z'], min: 3 },
});
```

### `unsafe` — the `no-unsafe-*` family toggle

`@typescript-eslint`'s `no-unsafe-*` family (argument, assignment, call,
member-access, return) can be noisy in projects that lean on `any` at trust
boundaries. Turn the whole family off with one flag (defaults to `true`):

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({ unsafe: false });
```

**Preset consumers** — spread the equivalent `disableUnsafe` block after the
preset (last-wins):

```js
import hsp from '@hsp-direct-llc/eslint-config';

export default [...hsp.configs.typescript, ...hsp.configs.disableUnsafe];
```

Both drive off the same canonical rule list, so they never drift apart. Because
the option's block is placed before `overrides`, you can still re-enable an
individual rule via `overrides`.

### `testFiles` — extend the test-file exemptions

Add extra test-file `globs` (appended to the defaults —
`**/__tests__/**/*.{ts,tsx}`, `**/*.test.{ts,tsx}`, `**/*.e2e.{ts,tsx}`) and
extra rule names to turn `off` in test files:

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  testFiles: {
    globs: ['**/*.spec.ts'],
    off: ['@typescript-eslint/no-magic-numbers'],
  },
});
```

**Preset consumers** — spread the zero-config `relaxTests` block after the
preset. It is scoped to the default test globs and turns off a fixed set of
rules that are noisy in tests (`id-length` and the `no-unsafe-*` family):

```js
import hsp from '@hsp-direct-llc/eslint-config';

export default [...hsp.configs.typescript, ...hsp.configs.relaxTests];
```

### `testFiles.project` / `projectOverrides` — secondary tsconfig projects

Both scope a **secondary** `parserOptions.project` to a file subset, for
consumers whose test files (or some other slice, e.g. `vite-plugins/**/*.ts`)
are covered by a different `tsconfig*.json` than the main
`project: './tsconfig.json'`. Each `project` path is resolved relative to
`tsconfigRootDir` — same resolution as the main block.

Both options target **TypeScript** files: a glob that also matches `.js`/`.mjs`
files will set `parserOptions.project` on them, but those files keep the
default (non-type-aware) parser, so the project is effectively ignored for
them. Scope override globs to `.ts`/`.tsx` (e.g. `vite-plugins/**/*.ts`, not
`vite-plugins/**`).

> **Gotcha:** the tsconfig named by `project` (or an override's `project`)
> must `include` every file its globs match — `testFiles.globs` for
> `testFiles.project`, `files` for each `projectOverrides` entry. A
> matched-but-not-included file makes typescript-eslint throw a hard parse
> error, not a warning.

`testFiles.project` scopes to the config's own computed test-file globs (the
defaults plus any `testFiles.globs`), so you don't restate them:

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  testFiles: { project: 'tsconfig.spec.json' },
});
```

`projectOverrides` takes arbitrary `{ files, project }` entries for any other
file subset (e.g. a Vite config folder that isn't part of the main tsconfig's
`include`):

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  projectOverrides: [{ files: ['vite-plugins/**/*.ts'], project: 'tsconfig.node.json' }],
});
```

Both are optional and additive — a file matching neither keeps the main
`./tsconfig.json`. `projectOverrides` blocks are emitted after the
`testFiles.project` block, so an explicit override wins for a file that
matches both.

## Architectural boundaries

Enforce architectural import rules by spreading a boundaries block after a
preset. Both factories wrap [`eslint-plugin-boundaries`](https://github.com/javierbrea/eslint-plugin-boundaries)
and take a `rootDir` (usually `import.meta.dirname`) to anchor path matching when
ESLint runs from a monorepo root.

### `withArchitecture` — layered React-app graph

```js
import { withReact, withArchitecture } from '@hsp-direct-llc/eslint-config';

export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withArchitecture({ rootDir: import.meta.dirname }),
];
```

`layers` defaults to the exported `HSP_ARCHITECTURE_LAYERS` (app / feature /
component / context / hooks / store / global). Each layer is a `LayerSpec`:

| Field | Meaning |
|-------|---------|
| `path` | micromatch pattern(s) under `src`; capture groups `(*)` allowed |
| `canImport` | layer names whose **public root** this layer may import (list a layer's own name to allow importing any peer's root) |
| `siblings` | same-capture top-level files may import each other (for isolated layers) |
| `encapsulated` | generate a `<layer>-internal` element: the root and its own internals may reference each other, but outside layers cannot reach the internals |

Pass a custom `layers` map for a non-standard layout, or extend the standard one:

```js
import { withArchitecture, HSP_ARCHITECTURE_LAYERS } from '@hsp-direct-llc/eslint-config';

export default [
  ...withArchitecture({
    rootDir: import.meta.dirname,
    layers: {
      ...HSP_ARCHITECTURE_LAYERS,
      widgets: { path: 'widgets/(*)/*', encapsulated: true, canImport: ['global'] },
    },
  }),
];
```

### `withModularity` — plain-TS folder encapsulation

```js
import { withTypescript, withModularity } from '@hsp-direct-llc/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withModularity({ rootDir: import.meta.dirname }),
];
```

Every top-level `src` folder is an encapsulated module — its public root
(`src/<folder>/*`, incl. `index.ts`) is importable by any folder, but its
sub-folders are private to it. Two folders are special:

| Element | Pattern | May import | May be imported by |
|---------|---------|------------|--------------------|
| `types` | `src/types/*` | only `types` | everyone |
| `types-internal` | `src/types/(*)/**` | only `types` | only `types` |
| `typings` | `src/typings/**` | any public root + `types` | no one |
| `module` | `src/(*)/*` | any module root, `types`, own internals | anyone |
| `module-internal` | `src/(*)/(*)/**` | any module root, `types`, own siblings | only its own module |

### `withWorkspace` — monorepo cross-package graph

```js
import { withReact, withWorkspace } from '@hsp-direct-llc/eslint-config';

export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withWorkspace({
    rootDir: import.meta.dirname,
    scope: '@enterprise',
    packagesRoot: 'clients/packages',
    crossCutting: ['test-utils'],
    graph: {
      app: { path: 'clients/apps/*', canImport: ['ui', 'api', 'hooks', 'core', 'types'] },
      ui: ['hooks', 'core', 'types'],
      api: ['types'],
      hooks: ['core', 'types'],
      core: ['types'],
      types: [],
      'test-utils': ['ui', 'hooks', 'core', 'types'],
    },
  }),
];
```

Unlike `withArchitecture`/`withModularity` (which govern folders *within* one
package), `withWorkspace` governs a one-way dependency graph *between* the
packages of a monorepo — the datastream-style `withPackages`/`boundaries`
concern. `graph` is a `Record<string, PackageSpec>` keyed by package name, with
no default — every consumer supplies its own. Each value is a `PackageSpec`:

| Form | Meaning |
|------|---------|
| `string[]` | a bare `canImport` allow-list; the package's source is matched at the default path `${packagesRoot}/${name}/**` |
| `{ canImport: string[]; path?: string \| string[] }` | same allow-list, with `path` overriding the source glob(s) — e.g. an `app` package that lives under `clients/apps/*` rather than `packagesRoot` |

Other options:

| Option | Meaning |
|--------|---------|
| `rootDir` | anchors `boundaries/root-path`; every `path`/default pattern resolves under it (required) |
| `packagesRoot` | where packages live, relative to `rootDir`; builds the default per-package pattern `${packagesRoot}/${name}/**`. Default `'packages'` |
| `crossCutting` | package names (e.g. `['test-utils']`) auto-appended to every *other* package's allow-list, deduped; a cross-cutting package keeps only its own list, not itself |
| `scope` | the import-name prefix (e.g. `'@enterprise'`) — used only by the `publicApiImports` companion block below |
| `publicApiImports` | emit an `hsp/workspace-imports` `no-restricted-imports` block forbidding a deep import into another package (`@scope/pkg/deep`) and requiring the package's public entry (`@scope/pkg`) instead. Default `Boolean(scope)` (on when a `scope` is given); throws if set `true` without `scope` |
| `ignore` | import patterns boundaries treats as external. Default `[]` |
| `tsconfigPath` | path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to their source, for boundaries classification. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json` |

The `publicApiImports` companion block (`hsp/workspace-imports`) applies to both
TS and JS files (`.ts`/`.tsx`/`.cts`/`.mts` and `.js`/`.jsx`/`.cjs`/`.mjs`) — a
deep import into another package is flagged regardless of which file type it's
written in.

**Matching is path-based, not import-name-based.** `eslint-plugin-boundaries`
classifies every element by the *file path* it resolves to — it never matches
against the raw import specifier. So a package's `pattern` is always a source-directory
glob (`clients/packages/ui/**`, or a `path` override), and a same-package
dependency is always allowed regardless of the graph (a same-package
"internal" dependency, skipped by boundaries' `checkInternals` default) — only
cross-package edges are checked against `canImport`.

> **Resolver precondition:** for a scoped import like `@enterprise/ui` to be
> governed by the graph at all, it must first **resolve** to a file inside the
> matched `ui` package's source — otherwise boundaries can't classify the
> target and the rule silently won't fire. `withWorkspace` points
> `import/resolver` at `<rootDir>/tsconfig.json` by default, so resolution
> succeeds only if that tsconfig's `paths` (or a workspace tool it defers to,
> e.g. pnpm/Yarn workspace linking) maps `@enterprise/<pkg>` to the package's
> source. If your resolving tsconfig isn't at `<rootDir>/tsconfig.json` (e.g. a
> dedicated paths/resolution tsconfig, or one that lives in a different
> folder), pass `tsconfigPath` to point the resolver at it instead. A relative
> intra-package import needs no such mapping — plain Node/TS module resolution
> already lands inside the same package.
