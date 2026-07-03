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

HSP type-hygiene rules (namespaced `hsp/`), all enabled at `error` by the presets that include them:

| Rule | Wired in | What it enforces |
|------|----------|------------------|
| `no-inline-object-type` | `typescript` | No inline object type literals in casts / generic args |
| `one-type-per-type-file` | `typescript` | A `*.type.ts` file declares at most one type |
| `no-exported-type-outside-type-file` | `typescript` | Exported top-level types must live in a `*.type.ts` file |
| `no-type-suffix-in-name` | `typescript` | Type/interface names must not end with the redundant `Type` suffix |
| `dts-in-typings` | `typescript` | Ambient `.d.ts` files must live in a `typings/` directory |
| `schema-one-per-file` | `typescript` | A `*.schema.ts` file declares at most one `…Schema` |
| `named-hook-return-type` | `typescript` | A `useX` hook's return type must be a named type, not an inline literal |
| `descriptive-generic-name` | `typescript` | Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare single letters |
| `no-jsx-ternary` | `react` | No ternary whose branches are JSX — use a `renderX` function with `if` guards |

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
