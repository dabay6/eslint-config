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
