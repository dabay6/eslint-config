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
