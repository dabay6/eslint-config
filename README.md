# @dabay6/eslint-config

Shared ESLint flat-config + custom rules for dabay6 Node projects.

## Usage

### Install

Add a `.npmrc` to your project root to point the `@dabay6` scope at the GitHub Packages registry:

```ini
@dabay6:registry=https://npm.pkg.github.com
```

You will also need a GitHub personal access token (PAT) or `GH_TOKEN` with the `read:packages` scope set as the `NODE_AUTH_TOKEN` environment variable (or configured in your `~/.npmrc`).

Then install:

```sh
npm i -D @dabay6/eslint-config eslint
```

> **ESLint 10 required (v2.0.0+).** This package requires ESLint 10
> (`peerDependencies: "eslint": ">=10 <11"`). ESLint 9 support was dropped in
> v2.0.0 (breaking change). If you are still on ESLint 9, pin
> `@dabay6/eslint-config@^1`.

### Preset one-liner (TypeScript projects)

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript];
```

### Factory path (non-standard layout / scoped import groups)

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  tsconfigRootDir: import.meta.dirname,
  namedGroups: [{ name: 'myscope', patterns: ['^@myscope/.+'], position: 'internal' }],
});
```

Named groups with `position: 'internal'` sort in the order they appear in the `namedGroups` array — for example, to place an `dabay6` cluster before an `enterprise` cluster, list `dabay6` before `enterprise`.

### Available presets

| Preset | Description |
|--------|-------------|
| `dabay6.configs.base` | JS/TS-agnostic rules (import order, unicorn, stylistic, perfectionist) |
| `dabay6.configs.typescript` | Extends `base` with typed TypeScript rules and the dabay6 custom rules |
| `dabay6.configs.react` | Extends `typescript` with React, jest-dom, and testing-library rules |
| `dabay6.configs.ink` | Extends `typescript` for [Ink](https://github.com/vadimdemedes/ink) (React for the terminal) — shared JSX rules, no HMR/DOM testing |
| `dabay6.configs.preact` | Extends `typescript` for [Preact](https://preactjs.com/) — shared JSX rules, DOM testing-library, fast-refresh hygiene |
| `dabay6.configs.tailwind` | Adds `eslint-plugin-tailwindcss` (opt-in; keep separate from React) |
| `dabay6.configs.zod` | Adds `eslint-plugin-zod` correctness rules; v4 preference/deprecation rules by default (`withZod({ version: 3 })` for Zod v3) |
| `dabay6.configs.html` | Opt-in: lints plain `.html` templates and `html` templates (htmx) — attribute order/formatting + fragment-safe HTML correctness |

Use `withReact({ componentLibrary: true })` to disable `react-refresh/only-export-components` for internal component library packages that are not direct HMR entry points.

### Zod schema linting (opt-in)

```js
import dabay6, { withZod } from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.zod,            // Zod v4 (default)
  // ...withZod({ version: 3 }), // for a Zod v3 project
];
```

### JSX presets: React, Ink, Preact

`withReact`, `withInk`, and `withPreact` all share one set of JSX hygiene rules
(the `@stylistic/jsx-*` rules, `dabay6/no-jsx-ternary`, and
`perfectionist/sort-jsx-props`), then add framework-specific pieces:

```js
// Ink CLI (React for the terminal): Node env, no react-refresh, no DOM testing-library.
import { withInk } from '@dabay6/eslint-config';

export default withInk({ tsconfigRootDir: import.meta.dirname });
```

```js
// Preact app: browser env, DOM testing-library, fast-refresh (Prefresh) hygiene.
import { withPreact } from '@dabay6/eslint-config';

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
import dabay6, { withHtml } from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.react,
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

Zero-config blocks you spread **after** a preset (flat-config is last-wins) to opt into a fixed adjustment without switching to the factory form. Each is also available as a named export (e.g. `import { disableUnsafe } from '@dabay6/eslint-config'`), and each has a factory-option equivalent for factory consumers.

| Block | Spread after a preset to… | Factory equivalent |
|-------|---------------------------|--------------------|
| `dabay6.configs.biomeCompat` | disable the `@stylistic/*` rules a formatter (Biome) owns | `formatter: 'biome'` |
| `dabay6.configs.disableUnsafe` | turn the `@typescript-eslint/no-unsafe-*` family off | `unsafe: false` |
| `dabay6.configs.relaxTests` | turn test-noisy rules (`id-length`, `no-unsafe-*`) off in test files | `testFiles: { off: [...] }` |

See [Per-consumer configuration](#per-consumer-configuration) for the factory options and [Using a formatter (Biome)](#using-a-formatter-biome) for `biomeCompat`. Every `dabay6.configs.*` getter returns a **fresh array** on each access, so spreading a block into multiple configs never risks cross-config mutation.

### Exports

Everything the package exposes, beyond the `dabay6.configs.*` presets above.

| Export | Kind | What it is |
|--------|------|------------|
| `default` | plugin | The `dabay6` plugin object: the custom rules plus the `configs` presets. It is the same object every preset registers, so adding it to `plugins` next to a preset is safe |
| `@dabay6/eslint-config/plugin` (default) | plugin | The same `dabay6` plugin, rules only; importing it does not load the presets. See [Using the rules without the presets](#using-the-rules-without-the-presets) |
| `withBase` | factory | JS/TS-agnostic base config (import order, unicorn, stylistic, perfectionist) |
| `withTypescript` | factory | `withBase` + typed typescript-eslint rules + the dabay6 custom rules |
| `withReact` | factory | `withTypescript` + React, jest-dom, testing-library, and fast-refresh rules |
| `withInk` | factory | `withTypescript` + the shared JSX rules for Ink |
| `withPreact` | factory | `withTypescript` + Preact JSX, DOM testing-library, fast-refresh |
| `withHtml` | factory | Standalone: `.html` templates and `html` tagged templates (htmx) |
| `withTailwind` | factory | Standalone: `eslint-plugin-tailwindcss`; opt in only if you use Tailwind |
| `withZod` | factory | Standalone: `eslint-plugin-zod` correctness rules (`{ version: 3 }` for Zod v3) |
| `withArchitecture` | factory | Layered React-app boundary graph — see [Architectural boundaries](#architectural-boundaries) |
| `withModularity` | factory | Plain-TS folder encapsulation graph |
| `withWorkspace` | factory | Monorepo cross-package boundary graph |
| `biomeCompat` | block | Pre-built array disabling the formatter-owned `@stylistic/*` rules |
| `disableUnsafe` | block | Pre-built array turning the `@typescript-eslint/no-unsafe-*` family off |
| `relaxTests` | block | Pre-built array turning test-noisy rules off, scoped to test files |
| `BIOME_OWNED_STYLISTIC_RULES` | constant | The `@stylistic/*` rule names Biome owns — the single source of truth behind `biomeCompat` and `formatter: 'biome'` |
| `NO_UNSAFE_RULES` | constant | The `@typescript-eslint/no-unsafe-*` rule names behind `disableUnsafe` and `unsafe: false` |
| `DABAY6_ARCHITECTURE_LAYERS` | constant | The default layer specs used by `withArchitecture` |

Types: `LayerSpec`, `NamedImportGroup`, and the option types for every factory —
`WithArchitectureOptions`, `WithBaseOptions`, `WithHtmlOptions`,
`WithInkOptions`, `WithModularityOptions`, `WithPreactOptions`,
`WithReactOptions`, `WithTypescriptOptions`, `WithWorkspaceOptions`,
`WithZodOptions`.

### Using the rules without the presets

To turn on individual `dabay6/` rules in your own config, without the presets,
import the rules-only plugin from the `/plugin` subpath:

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config/plugin';

export default [
  {
    plugins: { dabay6 },
    rules: { 'dabay6/no-namespace': 'error' },
  },
];
```

It is the same plugin object the presets register, so you can mix it with
`dabay6.configs.*` without a `Cannot redefine plugin` error. Its TypeScript
types need `moduleResolution` set to `node16`, `nodenext` or `bundler`. The
older `node` (`node10`) resolution ignores `exports` and cannot see the subpath.

## Custom rules

dabay6 type-hygiene rules (namespaced `dabay6/`), enabled by the presets that include them:

| Rule | Wired in | Severity | What it enforces |
|------|----------|----------|------------------|
| `descriptive-generic-name` | `typescript` | error | Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare single letters |
| `dts-in-typings` | `typescript` | error | Ambient `.d.ts` files must live in a `typings/` directory |
| `hook-naming` | `typescript` | error | A `*.hook.ts` filename must not start with the redundant `use` prefix; exported hooks must be `use`-prefixed |
| `named-hook-return-type` | `typescript` | error | A `useX` hook's return type must be a named type, not an inline literal |
| `no-children-prop` | `react` | error | Do not pass `children` as a JSX prop; nest children between the tags instead |
| `no-inferred-type-from-private-schema` | `typescript` | error | An exported type inferred from a Zod schema (`z.infer<typeof xSchema>`) must come from an *exported* schema |
| `no-inline-object-type` | `typescript`; also `vue` for `**/*.vue` | error | No inline object type literals in casts, generic args, type annotations, or nested inside a type/interface body |
| `no-jsx-ternary` | `react` | error | No ternary whose branches are JSX — use a `renderX` function with `if` guards |
| `no-namespace` | `base` | **warn** | Forbid namespace imports (`import * as X`), except type-only `import type * as X` |
| `no-relative-parent-import` | `typescript`; also `base` when the project has an alias mechanism | error | Disallow static `../` parent-relative imports; use a configured path alias instead |
| `no-schema-outside-schema-file` | `typescript` | error | A Zod `…Schema` const must live in its own `*.schema.ts` file |
| `no-type-outside-type-file` | `typescript` | error | Any top-level named type or interface must live in a `*.type.ts` file |
| `no-type-suffix-in-name` | `typescript` | error | Type/interface names must not end with the redundant `Type` suffix |
| `no-union-member-comment` | `typescript` | error | No leading comment on an inline union/intersection member — `perfectionist` sorting reorders the member and leaves the comment behind, so the doc ends up describing a different member. Use a named type, or a trailing comment |
| `one-type-per-type-file` | `typescript` | error | A `*.type.ts` file *exports* at most one type; non-exported helper types are unlimited |
| `prefer-relative-import` | `base` (`**/src/**` by default) | error | An alias, `baseUrl`-relative, or root-relative import whose target sits at or below the importing file's own directory must be written as a relative `./` import (autofixable) |
| `props-name-suffix` | `react` | error | In a `*.props.ts` file, exported type/interface names must end in `Props` |
| `require-jsdoc-internal` | `typescript` | **warn** | Non-exported functions/methods, non-exported types, interfaces, and `…Schema` consts, and plain top-level consts/variables must have a JSDoc block comment |
| `require-jsdoc-public` | `typescript` | error | Exported functions, public class methods, exported types/interfaces, and exported `…Schema` consts must have a JSDoc block comment |
| `schema-file-in-schemas-folder` | `typescript` | error | A `*.schema.ts` file must live under a `schemas/` folder (any depth) |
| `schema-one-per-file` | `typescript` | error | A `*.schema.ts` file declares at most one `…Schema` |
| `type-file-in-types-folder` | `typescript` | error | A `*.type.ts` file must live under a `types/` folder (any depth) |

### Test-file exemptions

In `**/__tests__/**`, `**/*.test.*`, and `**/*.e2e.*` files the following rules are turned **off** automatically:
`no-inferred-type-from-private-schema`, `no-inline-object-type`, `no-schema-outside-schema-file`,
`no-type-outside-type-file`, `no-union-member-comment`, `require-jsdoc-public`, `require-jsdoc-internal`
(via the `typescript` preset), and
`props-name-suffix` (via the `react` preset). The same block also turns off the stock rules `id-length`,
`unicorn/no-empty-file`, and `react-refresh/only-export-components`.

Those globs match `.ts`/`.tsx` only, so a `.vue` test helper is **not** exempt by default — `withVue`
enforces `no-inline-object-type` in every SFC. To exempt SFC test files, add their glob to
`testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honours it for `.vue` as the
`typescript` preset does for `.ts`.

`no-relative-parent-import`, `prefer-relative-import`, `no-children-prop`, `hook-naming`,
`schema-file-in-schemas-folder`, and `type-file-in-types-folder` remain **on** in test files — though the
import-shape pair only applies to test files that live under a `src` directory (see
[`importPaths`](#importpaths--scope-the-import-shape-rules)).

### Rule notes

**`prefer-relative-import`** — new in v6 (breaking). When VS Code writes an
import for you it starts from the highest-priority `tsconfig.json` path alias
and works down, so a file importing its own neighbour ends up with a specifier
like `@feat/user-management/components/roles/role-detail-slide-out/hooks/types/x.type`
where `./types/x.type` says the same thing in a fraction of the width. This rule
flags any import whose target resolves **at or below the importing file's own
directory** and autofixes it to the `./` form.

It resolves a specifier three ways, in order:

1. **Alias patterns** — `compilerOptions.paths` from `tsconfig.json` (falling
   back to `jsconfig.json`), plus the `#`-prefixed subpath aliases in
   package.json `imports`. Longest-prefix wins, matching TypeScript. When a
   `paths` entry lists several targets, the first that exists on disk is used.
2. **`baseUrl`-relative** — a bare specifier containing `/`, resolved against
   `compilerOptions.baseUrl`.
3. **Root-relative** — a leading-`/` specifier (the Vite/webpack form),
   resolved against the project root.

Forms 2 and 3 are ambiguous with real package names, so they are only reported
when the resolved target actually exists on disk — `lodash/get` is never
mistaken for a `baseUrl` path. Form 1 is an exact prefix match and needs no
disk access.

Covered nodes: `import` / `import type`, `export … from`, `export *`, and
dynamic `import()` with a string-literal source. `require()` is not covered.
Specifiers that are already relative, are `node:`/`data:`/`http(s):`/`file:`
prefixed, or carry a `?`/`!` suffix (Vite `?raw`, webpack loaders) are skipped,
as is a self-import.

Because the fix only ever emits `./`, it can never conflict with
`no-relative-parent-import` — the two rules are complements, and a specifier
they both leave alone is one that genuinely needs the alias.

Two things to know:

- Alias sources are read through the **TypeScript compiler API** when
  `typescript` is resolvable — an optional peer dependency, present for every
  `withTypescript` consumer because typescript-eslint peer-depends on it. That
  means comments, trailing commas, and `extends` chains all work, and `paths`
  inherited from a base config resolve against the config that declared them.
  A JavaScript-only project without TypeScript installed falls back to
  `JSON.parse`, which handles none of those; if the config then fails to parse,
  the package warns once on the console naming the file rather than silently
  disabling the rules.
- The autofix moves an import out of its alias group and into the sibling
  group, which `perfectionist/sort-imports` then wants re-sorted. A single
  `eslint --fix` run settles both, because ESLint applies fixes in multiple
  passes; a fix-less lint immediately after a manual edit may report the
  ordering.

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

**`dabay6/no-children-prop`** — new in v4 (React). Flags any JSX attribute named
`children`; nest children between the tags instead of passing them as a prop.

**`dabay6/no-schema-outside-schema-file`** — new in v4. A top-level exported
`…Schema` const found in any file that is not `*.schema.ts` is flagged; move it
into its own `*.schema.ts` file. The inverse of `schema-one-per-file`.

**`dabay6/type-file-in-types-folder`** — new in v4. A `*.type.ts` file must live
under a `types/` folder at any depth (`types/`, `types/math/`, etc.).

**`dabay6/hook-naming`** — new in v4. Active only in `*.hook.ts` files: the
filename stem must not start with the redundant `use` prefix (`useAuth.hook.ts`
→ `auth.hook.ts`), and every top-level exported function or arrow/function
const must be `use`-prefixed. Non-function exports (types, constants) are not
checked.

**`dabay6/props-name-suffix`** — new in v4 (React). In a `*.props.ts` file, every
top-level exported `type` or `interface` name must end in `Props`.
Non-exported helper types are out of scope.

**`dabay6/no-namespace`** — new in v4.1, replaces the stock `import-x/no-namespace`
in the `base` block (same `warn` severity, same JS+TS scope). Flags a namespace
import (`import * as X`) unless it is type-only (`import type * as X`) — a
type-only namespace import is erased at compile time (no runtime namespace
object), so the rule's tree-shaking rationale doesn't apply to it. This exempts
the `typeof import('x')` idiom (e.g. vitest's
`importOriginal<typeof import('x')>()`) without an `eslint-disable`.

`no-type-suffix-in-name` accepts an `allow` option for names where `Type` is integral:

```js
'dabay6/no-type-suffix-in-name': ['error', { allow: ['MimeType', 'ContentType'] }],
```

`descriptive-generic-name` accepts a `pattern` option (default `^T[A-Z][A-Za-z]+$`) and an `allow` option for exact names to exempt. It also offers an opt-in rename suggestion when scope resolution succeeds. Note: the suggested name always targets the default `T`-prefixed convention (e.g. `TData`, `TValue`), even when a custom `pattern` is configured, so a suggestion may not match a non-default `pattern`.

```js
'dabay6/descriptive-generic-name': ['error', { allow: ['T'], pattern: '^T[A-Z][A-Za-z]+$' }],
```

### Enforced stock rules

Beyond the custom `dabay6/` rules above, the presets turn on these stock rules to enforce hsp-dev-os conventions that don't need a custom rule (not the full stock set — just the convention-enforcing additions worth calling out):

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
import dabay6 from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.biomeCompat,
];
```

**Factory consumers** — pass `formatter: 'biome'`:

```js
import { withTypescript } from '@dabay6/eslint-config';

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
preserve current behavior. The `dabay6.configs.*` presets are themselves
discoverable: they autocomplete with their documentation in your editor.

### `overrides` — arbitrary rule-severity changes

The universal, typed escape hatch. A rules map merged as the **final** config
block (`dabay6/overrides`), so it wins last (flat-config is last-wins):

```js
import { withTypescript } from '@dabay6/eslint-config';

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
import dabay6 from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  { name: 'my-project/overrides', rules: { 'id-length': 'off' } },
];
```

### `idLength` — tune the `id-length` rule

`exceptions` are concatenated onto the defaults
(`['_', 'a', 'b', 'e', 'g', 'i', 'r']`); `min` overrides the default of `2`:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  idLength: { exceptions: ['x', 'y', 'z'], min: 3 },
});
```

### `internalPatterns` / `namedGroups` — import sorting

`perfectionist/sort-imports` classifies a specifier as `internal` when it
matches one of its `internalPattern` regexes. `withTypescript` derives those
automatically from your `tsconfig.json` `paths` keys, every directory directly
under `src/`, and `^#` (package.json subpath imports); `internalPatterns` adds
more on top.

`namedGroups` splits specific packages out of that pile into their own sorted
cluster. `position: 'leading'` puts the cluster above `builtin`/`external`
(where `react` belongs); `position: 'internal'` puts it below, and several
internal groups sort in the order you list them.

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  internalPatterns: ['^@acme/.+'],
  namedGroups: [
    { name: 'react', patterns: ['^react$', '^react-.+'], position: 'leading' },
    { name: 'dabay6', patterns: ['^@dabay6/.+'], position: 'internal' },
  ],
});
```

### `importPaths` — scope the import-shape rules

`dabay6/prefer-relative-import` and `dabay6/no-relative-parent-import` are wired in a
dedicated `dabay6/import-paths` config block, scoped by `files`. It defaults to
`['**/src/**']` — every `src` directory at any depth below your
`eslint.config.mjs`, which covers both a plain `src/` layout and a monorepo's
`apps/*/src` and `packages/*/src` — so build scripts, `vite.config.ts`, and
root-level config files are left alone.

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  importPaths: { files: ['**/src/**', 'tools/**'] },
});
```

Because the default pattern ends in `/**`, ESLint treats it as
*subdirectory-wide*: it scopes rules onto files another block already matches,
and never pulls a file type into the lint set on its own. Widening it to
`['**/*']` therefore restores the pre-v6 blast radius rather than adding new
files.

`dabay6/no-relative-parent-import` is only added to this block when the project
actually has an alias mechanism — `paths` in `tsconfig.json`/`jsconfig.json`, or
`imports` in package.json. Without one, `../` is the only specifier that can
work, and the rule (which has no autofix, and whose message tells you to use an
alias) would be unsatisfiable. This gate applies to the `withBase` wiring only:
the `typescript` preset still wires the rule unconditionally and repo-wide for
`.ts`/`.tsx` files, exactly as it did before v6 — so an alias-less TypeScript
project keeps the v5 behavior rather than gaining a new exemption.

### `tsconfigRootDir` — where aliases are discovered

Directory holding the project's `tsconfig.json` / `jsconfig.json` and
`package.json`; defaults to `process.cwd()`. `withTypescript` has always used it
to resolve `parserOptions.project` and derive import-sort groups; as of v6
`withBase` accepts it too, because that is where the import aliases above are
read from. Pass `import.meta.dirname` if you invoke ESLint from anywhere but the
project root.

### `unsafe` — the `no-unsafe-*` family toggle

`@typescript-eslint`'s `no-unsafe-*` family (argument, assignment, call,
member-access, return) can be noisy in projects that lean on `any` at trust
boundaries. Turn the whole family off with one flag (defaults to `true`):

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ unsafe: false });
```

**Preset consumers** — spread the equivalent `disableUnsafe` block after the
preset (last-wins):

```js
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, ...dabay6.configs.disableUnsafe];
```

Both drive off the same canonical rule list, so they never drift apart. Because
the option's block is placed before `overrides`, you can still re-enable an
individual rule via `overrides`.

### `testFiles` — extend the test-file exemptions

Add extra test-file `globs` (appended to the defaults —
`**/__tests__/**/*.{ts,tsx}`, `**/*.test.{ts,tsx}`, `**/*.e2e.{ts,tsx}`) and
extra rule names to turn `off` in test files:

```js
import { withTypescript } from '@dabay6/eslint-config';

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
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, ...dabay6.configs.relaxTests];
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
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  testFiles: { project: 'tsconfig.spec.json' },
});
```

`projectOverrides` takes arbitrary `{ files, project }` entries for any other
file subset (e.g. a Vite config folder that isn't part of the main tsconfig's
`include`):

```js
import { withTypescript } from '@dabay6/eslint-config';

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
import { withReact, withArchitecture } from '@dabay6/eslint-config';

export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withArchitecture({ rootDir: import.meta.dirname }),
];
```

`layers` defaults to the exported `DABAY6_ARCHITECTURE_LAYERS` (app / feature /
component / context / hooks / store / global). Each layer is a `LayerSpec`:

| Field | Meaning |
|-------|---------|
| `path` | micromatch pattern(s) under `src`; capture groups `(*)` allowed |
| `canImport` | layer names whose **public root** this layer may import (list a layer's own name to allow importing any peer's root) |
| `siblings` | same-capture top-level files may import each other (for isolated layers) |
| `encapsulated` | generate a `<layer>-internal` element: the root and its own internals may reference each other, but outside layers cannot reach the internals |

Pass a custom `layers` map for a non-standard layout, or extend the standard one:

```js
import { withArchitecture, DABAY6_ARCHITECTURE_LAYERS } from '@dabay6/eslint-config';

export default [
  ...withArchitecture({
    rootDir: import.meta.dirname,
    layers: {
      ...DABAY6_ARCHITECTURE_LAYERS,
      widgets: { path: 'widgets/(*)/*', encapsulated: true, canImport: ['global'] },
    },
  }),
];
```

### `withModularity` — plain-TS folder encapsulation

```js
import { withTypescript, withModularity } from '@dabay6/eslint-config';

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
import { withReact, withWorkspace } from '@dabay6/eslint-config';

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
| `publicApiImports` | emit an `dabay6/workspace-imports` `no-restricted-imports` block forbidding a deep import into another package (`@scope/pkg/deep`) and requiring the package's public entry (`@scope/pkg`) instead. Default `Boolean(scope)` (on when a `scope` is given); throws if set `true` without `scope` |
| `ignore` | import patterns boundaries treats as external. Default `[]` |
| `tsconfigPath` | path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to their source, for boundaries classification. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json` |

The `publicApiImports` companion block (`dabay6/workspace-imports`) applies to both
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
