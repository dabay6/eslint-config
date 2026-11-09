# dabay6/no-relative-parent-import

Disallow static `../` parent-relative imports; use a configured path alias instead. A `../../x` path
breaks when either file moves, and says nothing about where the target lives.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue` (also `base`, for files under `**/src/**`, when the project has a path alias)
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

The rule reports static imports and re-exports whose specifier starts with `../` or is `..`:
`import`, `import type`, `export … from` and `export * from`. Dynamic `import('../…')` expressions are
exempt on purpose, as a carve-out for bundlers.

👎 Incorrect:

```ts
import { x } from '../lib/x.js';
import type { T } from '../types/t.type.js';
export * from '../lib/barrel.js';
```

👍 Correct:

```ts
import { x } from './x.js';
import { x } from 'lib/x.js';
const m = await import('../mcp/thing.js');
```

It is the complement of [`prefer-relative-import`](./prefer-relative-import.md): that rule turns an
alias into `./` when the target sits below the importing file, and this one turns `../` into an alias
when it doesn't. A specifier both leave alone is one that genuinely needs the alias.

## Options

This rule has no options.

## Where it applies

The `typescript` preset turns the rule on for every `.ts` and `.tsx` file, test files included.

`withBase` adds it only to its `dabay6/import-paths` block, which the `importPaths` option scopes to
`**/src/**` by default, and only when the project has an alias mechanism: `paths` in
`tsconfig.json`/`jsconfig.json`, or `imports` in `package.json`. Without one, `../` is the only specifier
that can work, and the rule, which has no autofix and whose message says to use an alias, could not be
satisfied. In a JavaScript-only project with an alias, test files outside a `src` directory are
therefore not checked.

## History

New in v3. The alias gate for the `withBase` wiring came with `importPaths` in v6.
