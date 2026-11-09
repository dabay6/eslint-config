# dabay6/no-import-dist

Disallow importing from a local `dist` folder (`./dist`, `../dist/x`); import the source instead. Build
output is generated: it may be stale or missing, and importing it ties the file to how the project is
built.

- **Presets:** `base`, `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A specifier is reported when it is exactly `dist`, or when it starts with `.` and has a `dist` path
segment (`./dist`, `../dist/x`, `./lib/dist`). Every module reference is checked: `import` and
`export ... from` declarations, `import()`, `require()`, TypeScript's `import x = require('...')`, and
the type-only forms (`import type`, `export type ... from` and `import('...')` types). A template
literal counts when it has no expressions; a specifier built at run time is not checked.

A package path such as `pkg/dist/style.css` is allowed: it names a file a dependency publishes.
Absolute (`/abs/dist/x`) and alias (`@/dist/x`) specifiers are not reported either, since an alias may
point anywhere.

Specifiers are matched with forward slashes only. A backslash-separated specifier such as
`.\dist\x` is not reported.

The rule applies to every JavaScript and TypeScript file the preset lints, not only files under `src`,
and it stays on in test files. It has no autofix and no suggestion, because the right replacement, the
source path, can't be known from the specifier.

👎 Incorrect:

```ts
import { x } from '../dist/x';
import type { T } from './dist/types';
export * from './lib/dist';
const lazy = await import('../dist/lazy');
const cjs = require('./dist/index.cjs');
```

👍 Correct:

```ts
import { x } from '../src/x';
import 'pkg/dist/style.css';
import { y } from './distance';
const lazy = await import(`./dist/${name}`);
```

## Options

This rule has no options.

## Turning it off

A project with a legitimate case, such as a smoke test of its own build, turns the rule off for that
file. With a factory, pass `overrides`:

```ts
withTypescript({ overrides: { 'dabay6/no-import-dist': 'off' } });
```

With a preset, append a block:

```ts
export default [
  ...dabay6.configs.typescript,
  { files: ['scripts/smoke-test.mjs'], rules: { 'dabay6/no-import-dist': 'off' } },
];
```

## History

New in v8. Ported from the `no-import-dist` rule of
[eslint-plugin-antfu](https://github.com/antfu/eslint-plugin-antfu) (MIT). This version also checks
re-exports, `import()`, `require()`, TypeScript's `import x = require('...')` and `import('...')` types,
where the original checks only `import` declarations.
