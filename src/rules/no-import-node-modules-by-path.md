# dabay6/no-import-node-modules-by-path

Do not import a package by a path through `node_modules`; import it by its package name. A path such as
`../../node_modules/pkg/x` depends on where the package manager put the package, and skips the package's
own `exports` map.

- **Presets:** `base`, `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A specifier is reported when it contains `/node_modules/`, whether it is relative or absolute. Only the forward-slash form is matched, so `node_modules/pkg`,
`../node_modules` and backslash paths are not reported. Every
module reference is checked: `import` and `export ... from` declarations, `import()`, `require()`,
TypeScript's `import x = require('...')`, and the type-only forms (`import type`,
`export type ... from` and `import('...')` types). A template literal counts when it has no
expressions; a specifier built at run time is not checked.

The presets also turn on `import-x/no-relative-packages`, which catches a relative import into another
package of the same workspace. This rule catches any path through `node_modules`, absolute paths
included.

The rule applies to every JavaScript and TypeScript file the preset lints, not only files under `src`,
and it stays on in test files. It has no autofix and no suggestion, because the package name and the
path inside it can't be known for certain from the specifier.

👎 Incorrect:

```ts
import { x } from '../../node_modules/pkg/dist/x.js';
import type { T } from '../node_modules/pkg/types';
const cjs = require('/repo/node_modules/pkg/index.cjs');
```

👍 Correct:

```ts
import { x } from 'pkg';
import type { T } from 'pkg/types';
const cjs = require('pkg');
```

## Options

This rule has no options.

## Turning it off

With a factory, pass `overrides`:

```ts
withTypescript({ overrides: { 'dabay6/no-import-node-modules-by-path': 'off' } });
```

With a preset, append a block:

```ts
export default [
  ...dabay6.configs.typescript,
  { files: ['scripts/patch.mjs'], rules: { 'dabay6/no-import-node-modules-by-path': 'off' } },
];
```

## History

New in v8. Ported from the `no-import-node-modules-by-path` rule of
[eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT). This version also checks
re-exports, `import()`, TypeScript's `import x = require('...')` and `import('...')` types, where the
original checks only `import` declarations and `require()`.
