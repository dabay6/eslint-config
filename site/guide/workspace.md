# `withWorkspace` — monorepo cross-package graph

```js
import { withReact, withWorkspace } from '@dabay6/eslint-config';

export default [
  ...withReact({ tsconfigRootDir: import.meta.dirname }),
  ...withWorkspace({
    rootDir: import.meta.dirname,
    scope: '@acme',
    packagesRoot: 'clients/packages',
    crossCutting: ['test-utils'],
    graph: {
      app: { path: 'clients/apps/*', canImport: ['ui', 'api', 'hooks', 'core', 'types'] },
      ui: ['hooks', 'core', 'types'],
      api: ['types'],
      hooks: ['core', 'types'],
      core: ['types'],
      types: [],
      'test-utils': ['ui', 'hooks', 'core', 'types'],
    },
  }),
];
```

Unlike `withArchitecture`/`withModularity` (which govern folders *within* one
package), `withWorkspace` governs a one-way dependency graph *between* the
packages of a monorepo — the hand-rolled `withPackages`/`boundaries`
concern. `graph` is a `Record<string, PackageSpec>` keyed by package name, with
no default — every consumer supplies its own. Each value is a `PackageSpec`:

| Form | Meaning |
|------|---------|
| `string[]` | a bare `canImport` allow-list; the package's source is matched at the default path `${packagesRoot}/${name}/**` |
| `{ canImport: string[]; path?: string \| string[] }` | same allow-list, with `path` overriding the source glob(s) — e.g. an `app` package that lives under `clients/apps/*` rather than `packagesRoot` |

Other options:

| Option | Meaning |
|--------|---------|
| `rootDir` | anchors `boundaries/root-path`; every `path`/default pattern resolves under it (required) |
| `packagesRoot` | where packages live, relative to `rootDir`; builds the default per-package pattern `${packagesRoot}/${name}/**`. Default `'packages'` |
| `crossCutting` | package names (e.g. `['test-utils']`) auto-appended to every *other* package's allow-list, deduped; a cross-cutting package keeps only its own list, not itself |
| `scope` | the import-name prefix (e.g. `'@acme'`) — used only by the `publicApiImports` companion block below |
| `publicApiImports` | emit an `dabay6/workspace-imports` `no-restricted-imports` block forbidding a deep import into another package (`@scope/pkg/deep`) and requiring the package's public entry (`@scope/pkg`) instead. Default `Boolean(scope)` (on when a `scope` is given); throws if set `true` without `scope` |
| `ignore` | patterns for the paths of files to skip, relative to `rootDir`, such as `packages/legacy/**`; not import names. A matching file is skipped both when it is imported and when it does the importing. Default `[]`. See [Ignoring files](#ignoring-files) |
| `tsconfigPath` | path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to their source, for boundaries classification. A relative path resolves under `rootDir`; an absolute path is used as-is. It has to name one file, not a folder or a glob pattern; a path that names no file, or a tsconfig that cannot be loaded, is an error when the config is built. Default `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no tsconfig; with neither, imports resolve without a tsconfig |

The `publicApiImports` companion block (`dabay6/workspace-imports`) applies to both
TS and JS files (`.ts`/`.tsx`/`.cts`/`.mts` and `.js`/`.jsx`/`.cjs`/`.mjs`) — a
deep import into another package is flagged regardless of which file type it's
written in.

**Matching is path-based, not import-name-based.** `eslint-plugin-boundaries`
classifies every element by the *file path* it resolves to — it never matches
against the raw import specifier. So a package's `pattern` is always a source-directory
glob (`clients/packages/ui/**`, or a `path` override), and a same-package
dependency is always allowed regardless of the graph (a same-package
"internal" dependency, skipped by boundaries' `checkInternals` default) — only
cross-package edges are checked against `canImport`.

> **Resolver precondition:** for a scoped import like `@acme/ui` to be
> governed by the graph at all, it must first **resolve** to a file inside the
> matched `ui` package's source — otherwise boundaries can't classify the
> target and the rule silently won't fire. `withWorkspace` points
> `import/resolver` at `<rootDir>/tsconfig.json` by default, or at
> `<rootDir>/jsconfig.json` when there is no tsconfig, so resolution
> succeeds only if that file's `paths` (or a workspace tool it defers to,
> e.g. pnpm/Yarn workspace linking) maps `@acme/<pkg>` to the package's
> source. If your resolving tsconfig isn't at `<rootDir>/tsconfig.json` (e.g. a
> dedicated paths/resolution tsconfig, or one that lives in a different
> folder), pass `tsconfigPath` to point the resolver at it instead. It has to
> name one file, not a folder or a glob pattern, and a named file that is
> missing, or a tsconfig that cannot be loaded, is an error when the config is
> built. Write it with forward slashes. When the tsconfig's path has `*`, `?`,
> `(`, `[` or `{` in it, or, on Linux and macOS, a backslash in a folder's
> name, `withWorkspace` names it under `tsconfig.configFile` instead of
> `project`, so the resolver follows it from any working directory; a literal
> `*` in a folder's name still leaves aliased imports unresolved. Don't set
> `project` in a hand-written `import/resolver` block beside it: under such a
> folder the two clash, and every file reports
> `Resolve error: TypeError: projects.map is not a function`. Pass the path as
> `tsconfigPath` instead, or, for several tsconfigs, one tsconfig that lists
> them under `references`. A relative intra-package import needs no such
> mapping — plain Node/TS module resolution already lands inside the same
> package.

## Ignoring files

`ignore` matches file paths, never the name an import is written with: to skip
the package `@acme/legacy`, write `packages/legacy/**`.

- **`rootDir` has to be a real path** for a relative pattern to match: one with
  no symlink and no `..` in it. `import.meta.dirname` is one. For a folder above
  the config, use `path.resolve(import.meta.dirname, '..')`, not a string with
  `..` in it.
- **A file outside `rootDir`** is matched by its whole path, so its pattern
  starts with `**/`. Such a pattern matches nothing when a folder on that path
  has a name that starts with a dot.
