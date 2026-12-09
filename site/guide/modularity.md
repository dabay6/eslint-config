# `withModularity` — plain-TS folder encapsulation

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

Options:

| Option | Meaning |
|--------|---------|
| `rootDir` | the project's root folder, usually `import.meta.dirname`; module patterns and the default tsconfig are found under it (required) |
| `src` | source root under `rootDir`. Default `'src'` |
| `ignore` | import patterns boundaries treats as external. Default `[]` |
| `tsconfigPath` | the tsconfig (or jsconfig) whose `paths` aliases the plugin follows when it resolves an import. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no tsconfig. See [Resolving imports](#resolving-imports) |

## Resolving imports

The plugin can only check an import once it knows which file the import points
at. `withModularity` sets that up itself: it resolves imports with
[`eslint-import-resolver-typescript`](https://github.com/import-js/eslint-import-resolver-typescript).
So an import written through an alias (`@/billing/billing.ts`, or a package.json
`imports` alias that starts with `#`) and a relative import written without its
extension (`../billing/billing`) are checked like any other. The plugin
could not resolve either kind before, and you write no resolver settings of
your own. See [Import paths](/guide/import-paths) for the two kinds of alias.

- **Which tsconfig.** `tsconfigPath` decides which file's `paths` aliases the
  plugin follows. The preset's `tsconfigRootDir` does not: it belongs to the
  type-aware rules. With no `tsconfigPath`, the plugin uses
  `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no
  tsconfig.
- **No tsconfig at `rootDir`.** With neither file there, imports resolve without
  a tsconfig. That covers everything except `paths` aliases, so a project whose
  aliases live in another file names it:
  `withModularity({ rootDir, tsconfigPath: 'tsconfig.paths.json' })`.
- **Errors.** A `tsconfigPath` that names no file is an error when the config is
  built. `tsconfigPath` names one file, so a folder or a glob pattern is an
  error too. A tsconfig the resolver cannot load is also an error: one cut off
  mid-file, or one whose `extends` file is missing.
- **`.vue` files.** An import of a `.vue` file is checked only when its
  extension is written (`@/components/card/card.vue`). To check imports that
  leave it off, add a block after the factory that sets the resolver's
  `extensions`. Give the full list, because it replaces the resolver's own:
  `['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue']`.
  [Architectural boundaries](/guide/boundaries#resolving-imports) shows the
  block.
- **`Resolve error: unable to load resolver "typescript"`.** The plugin loads
  the resolver by name, and your package manager did not put it where the plugin
  looks. Install it in your project at major version 4, the one this package
  uses: `npm install -D eslint-import-resolver-typescript@4`.
