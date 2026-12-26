# Architectural boundaries

Enforce architectural import rules by spreading a boundaries block after a
preset. Both factories wrap [`eslint-plugin-boundaries`](https://github.com/javierbrea/eslint-plugin-boundaries)
and take a `rootDir` (usually `import.meta.dirname`) to anchor path matching when
ESLint runs from a monorepo root.

## `withArchitecture` — layered React-app graph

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

`withArchitecture` options:

| Option | Meaning |
|--------|---------|
| `rootDir` | the project's root folder, usually `import.meta.dirname`; layer patterns and the default tsconfig are found under it (required) |
| `src` | source root under `rootDir`. Default `'src'` |
| `layers` | the layer graph. Default `DABAY6_ARCHITECTURE_LAYERS` |
| `ignore` | import patterns boundaries treats as external. Default `[]` |
| `tsconfigPath` | the tsconfig (or jsconfig) whose `paths` aliases the plugin follows when it resolves an import. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no tsconfig. See [Resolving imports](#resolving-imports) |

## Resolving imports

The plugin can only check an import once it knows which file the import points
at. `withArchitecture` sets that up itself: it resolves imports with
[`eslint-import-resolver-typescript`](https://github.com/import-js/eslint-import-resolver-typescript).
So an import written through an alias (`@/store/app.store.ts`, or a package.json
`imports` alias that starts with `#`) and a relative import written without its
extension (`../store/app.store`) are checked like any other. The plugin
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
  `withArchitecture({ rootDir, tsconfigPath: 'tsconfig.paths.json' })`.
- **Errors.** A `tsconfigPath` that names no file is an error when the config is
  built. `tsconfigPath` names one file, so a folder or a glob pattern is an
  error too. A tsconfig the resolver cannot load is also an error: one cut off
  mid-file, or one whose `extends` file is missing.
- **Folder names the resolver could misread.** When the tsconfig's path has
  `*`, `?`, `(`, `[` or `{` in it, or, on Linux and macOS, a backslash in a
  folder's name, the factory names the tsconfig to the resolver under
  `tsconfig.configFile` instead of `project`. The boundaries check then follows
  it from any working directory. A folder with a literal `*` in its name is the
  exception: aliased imports there are not resolved, and so not checked. Write
  `tsconfigPath` with forward slashes.
- **Hand-written `import/resolver` blocks.** Don't set `project` in one beside
  this factory; pass the path as `tsconfigPath` instead. Under such a folder a
  hand-written `project` clashes with the factory's setting, and every file
  reports `Resolve error: TypeError: projects.map is not a function` (or, for
  an array, another `Resolve error`). Whether it clashes depends on where each
  checkout sits, so leave it out everywhere. If it named several tsconfigs, make
  one tsconfig that lists them under `references` and name that one. A block
  that sets other keys, such as `extensions` below, is fine.
- **`.vue` files.** An import of a `.vue` file is checked only when its
  extension is written (`@/components/card/card.vue`). To check imports that
  leave it off, add a block after the factory that sets the resolver's
  `extensions`. Give the full list, because it replaces the resolver's own. The
  block needs the resolver installed in your project too
  (`npm install -D eslint-import-resolver-typescript@4`):

  ```js
  export default [
    ...withVue({ tsconfigRootDir: import.meta.dirname }),
    ...withArchitecture({ rootDir: import.meta.dirname }),
    {
      settings: {
        'import/resolver': {
          typescript: { extensions: ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'] },
        },
      },
    },
  ];
  ```

- **`Resolve error: unable to load resolver "typescript"`, or `typescript with
  invalid interface loaded as resolver`.** A resolver block of your own names the
  resolver `typescript`, and your package manager did not put it where the plugin
  looks. Install it in your project at major version 4, the one this package
  uses: `npm install -D eslint-import-resolver-typescript@4`.
