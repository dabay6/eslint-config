# dabay6/prefer-relative-import

An alias, `baseUrl`-relative or root-relative import whose target sits at or below the importing file's
directory must be written as a relative `./` import. When VS Code writes an import for you it starts
from the highest-priority `tsconfig.json` path alias and works down, so a file importing its own
neighbour ends up with a specifier like
`@feat/user-management/components/roles/role-detail-slide-out/hooks/types/x.type`, where
`./types/x.type` says the same thing in a fraction of the width.

- **Presets:** `base`, `typescript`, `react`, `ink`, `preact`, `vue` (only files under `**/src/**` by default; see the `importPaths` option)
- **Severity:** error
- **Fixable:** autofix
- **Test files:** on

## Rule details

The rule reports any import whose target resolves at or below the importing file's own directory, and
autofixes it to the `./` form.

👎 Incorrect:

```ts
// src/features/users/user-card.ts
import type { UserCardStatus } from '@feat/users/types/user-card-status.type';
```

👍 Correct:

```ts
// src/features/users/user-card.ts
import type { UserCardStatus } from './types/user-card-status.type';
import { formatDate } from '@lib/format-date';
```

Covered nodes: `import` and `import type`, `export … from`, `export *`, and dynamic `import()` with a
string-literal source. `require()` is not covered. Specifiers that are already relative, are `node:`,
`data:`, `http(s):` or `file:` prefixed, or carry a `?` or `!` suffix (Vite `?raw`, webpack loaders) are
skipped, as is a self-import.

Because the fix only ever writes `./`, it can never conflict with
[`no-relative-parent-import`](./no-relative-parent-import.md). The two rules are complements, and a
specifier they both leave alone is one that genuinely needs the alias.

## How specifiers are resolved

The rule resolves a specifier three ways, in order:

1. **Alias patterns:** `compilerOptions.paths` from `tsconfig.json` (falling back to `jsconfig.json`),
   plus the `#`-prefixed subpath aliases in `package.json` `imports`. The longest prefix wins, as in
   TypeScript. When a `paths` entry lists several targets, the first that exists on disk is used.
2. **`baseUrl`-relative:** a bare specifier containing `/`, resolved against `compilerOptions.baseUrl`.
3. **Root-relative:** a specifier with a leading `/` (the Vite and webpack form), resolved against the
   project root.

Forms 2 and 3 are ambiguous with real package names, so they are reported only when the resolved target
exists on disk: `lodash/get` is never mistaken for a `baseUrl` path. Form 1 is an exact prefix match
and needs no disk access.

Two things to know:

- Alias sources are read through the TypeScript compiler API when `typescript` is resolvable. It is an
  optional peer dependency, present for every `withTypescript` consumer because typescript-eslint
  depends on it. So comments, trailing commas and `extends` chains all work, and `paths` inherited from
  a base config resolve against the config that declared them. A JavaScript-only project without
  TypeScript installed falls back to `JSON.parse`, which handles none of those; if the config then fails
  to parse, the package warns once on the console, naming the file, rather than silently turning the
  rules off.
- The autofix moves an import out of its alias group and into the sibling group, which
  `perfectionist/sort-imports` then wants re-sorted. A single `eslint --fix` run settles both, because
  ESLint applies fixes in several passes; a lint without `--fix` straight after a manual edit may report
  the ordering.

## Options

The presets fill these in from the project's own config files (read from `tsconfigRootDir`), so you
set them only when wiring the rule by hand.

- `aliases` (object of string arrays, default `{}`): path-alias patterns and their targets, in the
  shape of `compilerOptions.paths`.
- `baseUrl` (string, optional): the directory bare specifiers resolve against.
- `rootDir` (string, optional): the project root that root-relative (`/…`) specifiers resolve against.

```js
'dabay6/prefer-relative-import': ['error', { aliases: { '@feat/*': ['src/features/*'] }, rootDir: './' }],
```

## Where it applies

`withBase` wires the rule in its `dabay6/import-paths` block, which the `importPaths` option scopes to
`**/src/**` by default. Test files are checked like any other file inside that scope, and not at all
outside it. See [`importPaths`: scope the import-shape rules](https://dabay6.github.io/eslint-config/guide/import-paths).

## History

New in v6 (breaking).
