<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/eslint-config/logo/bonsai-mark-dark.svg">
    <img src="docs/brand/eslint-config/logo/bonsai-mark-light.svg" alt="The @dabay6/eslint-config bonsai" width="160">
  </picture>
</p>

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

> **ESLint 10.4 or later required (v9.0.0+).** This package requires ESLint 10.4
> (`peerDependencies: "eslint": ">=10.4 <11"`): v9.0.0 raised the floor from 10.0
> for the `.gitignore` support, which uses ESLint's own `includeIgnoreFile`. ESLint 9
> support was dropped in v2.0.0 (breaking change). If you are still on ESLint 9, pin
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

### Inspecting the resolved config

To see what the presets resolve to in your own project, run
[`@eslint/config-inspector`](https://github.com/eslint/config-inspector), ESLint's browser view of a
flat config, from the project's root:

```sh
npx @eslint/config-inspector
```

It lists every config block by its `name` (`enterprise/ignores`, `dabay6/import-paths`,
`dabay6/overrides` and so on), and for any file path it shows which blocks match and which rules apply,
at what severity. It is the quickest way to check why a rule is or isn't on for a file.

## Custom rules

dabay6 type-hygiene rules (namespaced `dabay6/`), enabled by the presets that include them. Each rule
links to its own doc, with examples, options and history; your editor's "show documentation" for a
`dabay6/` error opens the same page.

| Rule | Wired in | Severity | What it enforces |
|------|----------|----------|------------------|
| [`descriptive-generic-name`](src/rules/descriptive-generic-name.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare single letters |
| [`dts-in-typings`](src/rules/dts-in-typings.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Ambient `.d.ts` files must live in a `typings/` directory |
| [`hook-naming`](src/rules/hook-naming.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.hook.ts` filename must not start with the redundant `use` prefix, and exported hooks must be `use`-prefixed |
| [`named-hook-return-type`](src/rules/named-hook-return-type.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | The return type of a `useX` hook must be a named type, not an inline object literal |
| [`no-children-prop`](src/rules/no-children-prop.md) | `react` | error | Do not pass `children` as a JSX prop; nest children between the tags instead |
| [`no-import-dist`](src/rules/no-import-dist.md) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | error | Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead |
| [`no-import-node-modules-by-path`](src/rules/no-import-node-modules-by-path.md) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | error | Do not import a package by a path through `node_modules`; import it by its package name |
| [`no-inferred-type-from-private-schema`](src/rules/no-inferred-type-from-private-schema.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | An exported type inferred from a Zod schema (`z.infer<typeof xSchema>`) must come from an exported schema |
| [`no-inline-object-type`](src/rules/no-inline-object-type.md) | `typescript`, `react`, `ink`, `preact`, `vue` (also every `**/*.vue` file in `vue`, including test files) | error | No inline object type literals in casts, generic arguments, type annotations, or nested inside a type or interface body |
| [`no-jsx-ternary`](src/rules/no-jsx-ternary.md) | `react`, `ink`, `preact` | error | No ternary whose branches are JSX; use a `renderX` function with `if` guards |
| [`no-namespace`](src/rules/no-namespace.md) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | warn | Forbid namespace imports (`import * as X`), except type-only `import type * as X` |
| [`no-relative-parent-import`](src/rules/no-relative-parent-import.md) | `typescript`, `react`, `ink`, `preact`, `vue` (also `base`, for files under `**/src/**`, when the project has a path alias) | error | Disallow static `../` parent-relative imports; use a configured path alias instead |
| [`no-schema-outside-schema-file`](src/rules/no-schema-outside-schema-file.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A Zod `…Schema` const must live in its own `*.schema.ts` file |
| [`no-type-outside-type-file`](src/rules/no-type-outside-type-file.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Any top-level named type or interface must live in a `*.type.ts` file |
| [`no-type-suffix-in-name`](src/rules/no-type-suffix-in-name.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Type and interface names must not end with the redundant `Type` suffix |
| [`no-union-member-comment`](src/rules/no-union-member-comment.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | No leading comment on an inline union or intersection member; use a named type or a trailing comment |
| [`one-type-per-type-file`](src/rules/one-type-per-type-file.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.type.ts` file exports at most one type; non-exported helper types are unlimited |
| [`prefer-relative-import`](src/rules/prefer-relative-import.md) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` (only files under `**/src/**` by default; see the `importPaths` option) | error | An alias, `baseUrl`-relative or root-relative import whose target sits at or below the directory of the importing file must be written as a relative `./` import |
| [`props-name-suffix`](src/rules/props-name-suffix.md) | `react` | error | In a `*.props.ts` file, exported type and interface names must end in `Props` |
| [`require-jsdoc-internal`](src/rules/require-jsdoc-internal.md) | `typescript`, `react`, `ink`, `preact`, `vue` | warn | Non-exported functions and methods, non-exported types, interfaces and `…Schema` consts, and plain top-level consts and variables must have a JSDoc block comment |
| [`require-jsdoc-public`](src/rules/require-jsdoc-public.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Exported functions, public class methods, exported types and interfaces, and exported `…Schema` consts must have a JSDoc block comment |
| [`schema-file-in-schemas-folder`](src/rules/schema-file-in-schemas-folder.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.schema.ts` file must live under a `schemas/` folder (any depth) |
| [`schema-one-per-file`](src/rules/schema-one-per-file.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.schema.ts` file declares at most one `…Schema` |
| [`type-file-in-types-folder`](src/rules/type-file-in-types-folder.md) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.type.ts` file must live under a `types/` folder (any depth) |

**Credits.** [`no-import-dist`](src/rules/no-import-dist.md) and
[`no-import-node-modules-by-path`](src/rules/no-import-node-modules-by-path.md) are derived from the rules
of the same names in [eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT, Copyright
(c) 2021-PRESENT Anthony Fu). No other rule, doc or feature in this package is derived from it.

### Test-file exemptions

In `**/__tests__/**`, `**/*.test.*` and `**/*.e2e.*` files (`.ts` and `.tsx`), the presets turn these `dabay6/` rules off: [`no-inferred-type-from-private-schema`](src/rules/no-inferred-type-from-private-schema.md), [`no-inline-object-type`](src/rules/no-inline-object-type.md), [`no-schema-outside-schema-file`](src/rules/no-schema-outside-schema-file.md), [`no-type-outside-type-file`](src/rules/no-type-outside-type-file.md), [`no-union-member-comment`](src/rules/no-union-member-comment.md), [`props-name-suffix`](src/rules/props-name-suffix.md), [`require-jsdoc-internal`](src/rules/require-jsdoc-internal.md) and [`require-jsdoc-public`](src/rules/require-jsdoc-public.md).

Every other `dabay6/` rule stays on in test files; each rule's doc says which applies to it. The same
block also turns off the stock rules `id-length`, `unicorn/no-empty-file`, and
`react-refresh/only-export-components`.

Those globs match `.ts`/`.tsx` only, so a `.vue` test helper is **not** exempt by default — `withVue`
enforces [`no-inline-object-type`](src/rules/no-inline-object-type.md) in every SFC. To exempt SFC test
files, add their glob to `testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honours it for
`.vue` as the `typescript` preset does for `.ts`.

The two import-shape rules, [`no-relative-parent-import`](src/rules/no-relative-parent-import.md) and
[`prefer-relative-import`](src/rules/prefer-relative-import.md), stay on in test files, but their
`withBase` wiring only reaches files under a `src` directory (see
[`importPaths`](#importpaths--scope-the-import-shape-rules)).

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

The option is typed (new in v9.1). It knows the options of every rule the package
bundles: ESLint's core rules, every plugin the factories register, and the
`dabay6/` rules. A known rule name autocompletes in your editor, and options of
the wrong shape are a type error. Any other rule name is accepted with any
options, so rules from plugins you add yourself still type-check, and so does a
whole `Linter.RulesRecord`, such as another plugin's `configs.recommended.rules`.
The types don't catch a misspelled rule name: ESLint rejects it when it loads the
config. `withHtml` and `withZod` type their `overrides` the same way.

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

### `gitignore` — skip what your `.gitignore` lists

New in v9. `withBase`, and every factory built on it, reads the `.gitignore` in `tsconfigRootDir` (by
default the working directory) and adds its patterns to the global ignores, as the `dabay6/gitignore`
block. The patterns match relative to the folder that holds the file, as git reads them, even when that
folder is above or below the folder that holds your `eslint.config.*` (the usual case in a monorepo).
Only that one file is read: nested `.gitignore` files and `.git/info/exclude` are not. A missing
`.gitignore` is skipped; one that exists but can't be read throws, with its path.

The block comes before the package's own ignore list (`enterprise/ignores`, which holds `dist`,
`coverage`, `node_modules`, `.git` and the rest), so a `!` line in your `.gitignore` can't bring back
anything that list ignores. A `!` line also can't bring back a file inside a folder the `.gitignore`
ignores as a whole (`build/`), as in git itself; use `gitignore: false` then.

To lint the files your `.gitignore` lists, turn it off:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ gitignore: false });
```

With a preset, append a global-ignores block with a `!` pattern for each file you want linted again
(here the `.gitignore` lists `*.gen.ts`):

```js
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, { ignores: ['!src/api.gen.ts'] }];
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
