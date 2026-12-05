# Rules

dabay6 type-hygiene rules (namespaced `dabay6/`), enabled by the presets that include them. Each rule
links to its own page, with examples, options and history; your editor's "show documentation" for a
`dabay6/` error opens the same page.

| Rule | Wired in | Severity | What it enforces |
|------|----------|----------|------------------|
| [`descriptive-generic-name`](/rules/descriptive-generic-name) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, `TContext`), not bare single letters |
| [`dts-in-typings`](/rules/dts-in-typings) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Ambient `.d.ts` files must live in a `typings/` directory |
| [`hook-naming`](/rules/hook-naming) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.hook.ts` filename must not start with the redundant `use` prefix, and exported hooks must be `use`-prefixed |
| [`named-hook-return-type`](/rules/named-hook-return-type) | `typescript`, `react`, `ink`, `preact`, `vue` | error | The return type of a `useX` hook must be a named type, not an inline object literal |
| [`no-children-prop`](/rules/no-children-prop) | `react` | error | Do not pass `children` as a JSX prop; nest children between the tags instead |
| [`no-import-dist`](/rules/no-import-dist) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | error | Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead |
| [`no-import-node-modules-by-path`](/rules/no-import-node-modules-by-path) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | error | Do not import a package by a path through `node_modules`; import it by its package name |
| [`no-inferred-type-from-private-schema`](/rules/no-inferred-type-from-private-schema) | `typescript`, `react`, `ink`, `preact`, `vue` | error | An exported type inferred from a Zod schema (`z.infer<typeof xSchema>`) must come from an exported schema |
| [`no-inline-object-type`](/rules/no-inline-object-type) | `typescript`, `react`, `ink`, `preact`, `vue` (also every `**/*.vue` file in `vue`, including test files) | error | No inline object type literals in casts, generic arguments, type annotations, or nested inside a type or interface body |
| [`no-jsx-ternary`](/rules/no-jsx-ternary) | `react`, `ink`, `preact` | error | No ternary whose branches are JSX; use a `renderX` function with `if` guards |
| [`no-namespace`](/rules/no-namespace) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` | warn | Forbid namespace imports (`import * as X`), except type-only `import type * as X` |
| [`no-relative-parent-import`](/rules/no-relative-parent-import) | `typescript`, `react`, `ink`, `preact`, `vue` (also `base`, for files under `**/src/**`, when the project has a path alias) | error | Disallow static `../` parent-relative imports; use a configured path alias instead |
| [`no-schema-outside-schema-file`](/rules/no-schema-outside-schema-file) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A Zod `…Schema` const must live in its own `*.schema.ts` file |
| [`no-type-outside-type-file`](/rules/no-type-outside-type-file) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Any top-level named type or interface must live in a `*.type.ts` file |
| [`no-type-suffix-in-name`](/rules/no-type-suffix-in-name) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Type and interface names must not end with the redundant `Type` suffix |
| [`no-union-member-comment`](/rules/no-union-member-comment) | `typescript`, `react`, `ink`, `preact`, `vue` | error | No leading comment on an inline union or intersection member; use a named type or a trailing comment |
| [`one-type-per-type-file`](/rules/one-type-per-type-file) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.type.ts` file exports at most one type; non-exported helper types are unlimited |
| [`prefer-relative-import`](/rules/prefer-relative-import) | `base`, `typescript`, `react`, `ink`, `preact`, `vue` (only files under `**/src/**` by default; see the `importPaths` option) | error | An alias, `baseUrl`-relative or root-relative import whose target sits at or below the directory of the importing file must be written as a relative `./` import |
| [`props-name-suffix`](/rules/props-name-suffix) | `react` | error | In a `*.props.ts` file, exported type and interface names must end in `Props` |
| [`require-jsdoc-internal`](/rules/require-jsdoc-internal) | `typescript`, `react`, `ink`, `preact`, `vue` | warn | Non-exported functions and methods, non-exported types, interfaces and `…Schema` consts, and plain top-level consts and variables must have a JSDoc block comment |
| [`require-jsdoc-public`](/rules/require-jsdoc-public) | `typescript`, `react`, `ink`, `preact`, `vue` | error | Exported functions, public class methods, exported types and interfaces, and exported `…Schema` consts must have a JSDoc block comment |
| [`schema-file-in-schemas-folder`](/rules/schema-file-in-schemas-folder) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.schema.ts` file must live under a `schemas/` folder (any depth) |
| [`schema-one-per-file`](/rules/schema-one-per-file) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.schema.ts` file declares at most one `…Schema` |
| [`type-file-in-types-folder`](/rules/type-file-in-types-folder) | `typescript`, `react`, `ink`, `preact`, `vue` | error | A `*.type.ts` file must live under a `types/` folder (any depth) |

**Credits.** [`no-import-dist`](/rules/no-import-dist) and
[`no-import-node-modules-by-path`](/rules/no-import-node-modules-by-path) are derived from the rules
of the same names in [eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT, Copyright
(c) 2021-PRESENT Anthony Fu). No other rule, doc or feature in this package is derived from it.
