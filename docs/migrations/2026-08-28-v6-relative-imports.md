# Migration: v6 import-shape rules

**Package version:** 6.0.0
**Breaking change type:** New lint error + widened rule scope (JavaScript files)

---

## What changed

Two things:

1. A new rule, **`dabay6/prefer-relative-import`** (error, autofixable), flags an
   import whose target resolves at or below the importing file's own directory
   and shortens it to a `./` specifier.
2. Both import-shape rules now live in a new **`dabay6/import-paths`** config block
   contributed by `withBase`, scoped to `['**/src/**']` by default. That means
   `dabay6/no-relative-parent-import` — previously `typescript`-only, so TS files
   only — now also applies to `.js`, `.cjs`, and `.mjs` files under a `src`
   directory, **when the project has an alias mechanism**.

---

## New errors consumers will see on upgrade

### `dabay6/prefer-relative-import` (new — error, autofixable)

VS Code writes imports starting from the highest-priority path alias, so a file
importing its own neighbour gets a specifier that is long for no reason:

```ts
// src/features/user-management/components/roles/role-detail-slide-out/hooks/config.hook.ts

// Before (now flagged — 118 characters of specifier):
import type { Config } from '@feat/user-management/components/roles/role-detail-slide-out/hooks/types/config.type';

// After (what --fix writes):
import type { Config } from './types/config.type';
```

It fires on `import` / `import type`, `export … from`, `export *`, and dynamic
`import()` with a literal source. It never emits `../`, so it can only ever
shorten a specifier.

**Fix:** `eslint --fix`. This rule is fully autofixable, and the fix is a pure
specifier rewrite — no semantic change.

One caveat when fixing by hand: the shortened import moves from the alias group
into the sibling group, so `perfectionist/sort-imports` will want it re-sorted.
`eslint --fix` handles both in one run because ESLint applies fixes in passes.

### `dabay6/no-relative-parent-import` in JavaScript files

Previously wired only in the `typescript` preset, which scopes it to
`.ts`/`.tsx`/`.cts`/`.mts`. It is now also contributed by `withBase`, so a
`../` import in a `.js`/`.cjs`/`.mjs` file under `src` is an error too.

This is **conditional**: the rule is only added when the project actually has an
alias mechanism — `paths` in `tsconfig.json` or `jsconfig.json`, or `imports` in
`package.json`. Without one, `../` is the only specifier that can work, and the
rule has no autofix and no valid advice to give, so it stays off.

**Fix:** replace the `../` specifier with the configured alias, exactly as in a
TypeScript file.

---

## Scope, and how to change it

The `dabay6/import-paths` block defaults to `files: ['**/src/**']` — every `src`
directory at any depth below your `eslint.config.mjs`. Build scripts,
`vite.config.ts`, `tools/`, and root-level config files are **not** covered.

```js
export default withTypescript({
  importPaths: { files: ['**/src/**', 'tools/**'] },
});
```

To opt out entirely while you migrate:

```js
export default withTypescript({
  overrides: { 'dabay6/prefer-relative-import': 'off' },
});
```

`withTypescript` still wires `dabay6/no-relative-parent-import` unconditionally and
repo-wide for TypeScript files, as it did before v6 — so no TypeScript consumer
loses coverage they had.

---

## Things that can surprise you

- **Alias discovery goes through the TypeScript compiler API.** `typescript` is
  declared as an optional peer dependency and loaded lazily; it is present for
  every `withTypescript` consumer because typescript-eslint peer-depends on it.
  Comments, trailing commas, and `extends` chains are handled, and `paths`
  inherited from a base config resolve against the config that declared them
  (TypeScript's `pathsBasePath`), not the project root. A JavaScript-only
  project without TypeScript falls back to `JSON.parse` — no comments, no
  `extends` — and warns once on the console if that fails, naming the file.
- **`baseUrl` and `/src/…` forms require the file to exist on disk.** Those two
  resolution modes are ambiguous with real package names, so they are only
  reported when the target is really there. Alias-pattern matches need no disk
  access.
- **The default glob cannot add files to your lint set.** A `files` pattern
  ending in `/**` is subdirectory-wide in ESLint: it scopes rules onto files
  another block already matches. `**/src/**` will not cause a previously
  unlinted file type to start being linted.
