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
| `hsp.configs.tailwind` | Adds `eslint-plugin-tailwindcss` (opt-in; keep separate from React) |

Use `withReact({ componentLibrary: true })` to disable `react-refresh/only-export-components` for internal component library packages that are not direct HMR entry points.

> **Note (v2.0.0):** `eslint-plugin-jest-dom` rules are **not included** in the
> `react` preset. The plugin has no ESLint 10 release (upstream merged support
> Feb 2026 but has not published it). jest-dom rules will be restored in a
> follow-up release once the upstream package ships ESLint 10 support.

## Custom rules

HSP type-hygiene rules (namespaced `hsp/`), enabled by the presets that include them:

| Rule | Wired in | Severity | What it enforces |
|------|----------|----------|------------------|
| `no-inline-object-type` | `typescript` | error | No inline object type literals in casts, generic args, or type annotations |
| `one-type-per-type-file` | `typescript` | error | A `*.type.ts` file declares at most one type |
| `no-type-outside-type-file` | `typescript` | error | Any top-level named type or interface must live in a `*.type.ts` file |
| `no-relative-parent-import` | `typescript` | error | Disallow static `../` parent-relative imports; use a configured path alias instead |
| `require-jsdoc-public` | `typescript` | error | Exported functions and public class methods must have a JSDoc block comment |
| `require-jsdoc-internal` | `typescript` | **warn** | Non-exported functions and private/protected class methods must have a JSDoc block comment |
| `no-type-suffix-in-name` | `typescript` | error | Type/interface names must not end with the redundant `Type` suffix |
| `dts-in-typings` | `typescript` | error | Ambient `.d.ts` files must live in a `typings/` directory |
| `schema-one-per-file` | `typescript` | error | A `*.schema.ts` file declares at most one `…Schema` |
| `named-hook-return-type` | `typescript` | error | A `useX` hook's return type must be a named type, not an inline literal |
| `descriptive-generic-name` | `typescript` | error | Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare single letters |
| `no-jsx-ternary` | `react` | error | No ternary whose branches are JSX — use a `renderX` function with `if` guards |

### Test-file exemptions

In `**/__tests__/**`, `**/*.test.*`, and `**/*.e2e.*` files the following rules are turned **off** automatically:
`no-inline-object-type`, `no-type-outside-type-file`, `require-jsdoc-public`, `require-jsdoc-internal`.
`no-relative-parent-import` remains **on** in test files.

### Rule notes

**`no-inline-object-type`** — extended in v3 to cover type annotation positions
(variable types, parameter types, return types) in addition to casts and generic
arguments. Exemptions for `Record<…>`, `Array<…>`, and `Partial<…>` still apply.

**`no-type-outside-type-file`** — extended in v3 from exported-only to any
top-level named type or interface. Renamed from `no-exported-type-outside-type-file`.
`.d.ts` and `.props.ts` filenames are exempt.

**`no-relative-parent-import`** — new in v3. Flags static `../` parent imports
and re-exports. Dynamic `import('../…')` expressions are intentionally exempt as
a bundler carve-out.

**`require-jsdoc-public` / `require-jsdoc-internal`** — new in v3. "Documentable"
covers: top-level `FunctionDeclaration`, class `MethodDefinition` of kind
`method`/`constructor`, and `VariableDeclarator`/`PropertyDefinition` whose init
is an arrow or function expression. Getters, setters, object-literal shorthand
methods, and function overload signatures are exempt. `require-jsdoc-internal`
is wired at `warn` (not `error`) to allow gradual adoption.

`no-type-suffix-in-name` accepts an `allow` option for names where `Type` is integral:

```js
'hsp/no-type-suffix-in-name': ['error', { allow: ['MimeType', 'ContentType'] }],
```

`descriptive-generic-name` accepts a `pattern` option (default `^T[A-Z][A-Za-z]+$`) and an `allow` option for exact names to exempt. It also offers an opt-in rename suggestion when scope resolution succeeds. Note: the suggested name always targets the default `T`-prefixed convention (e.g. `TData`, `TValue`), even when a custom `pattern` is configured, so a suggestion may not match a non-default `pattern`.

```js
'hsp/descriptive-generic-name': ['error', { allow: ['T'], pattern: '^T[A-Z][A-Za-z]+$' }],
```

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
