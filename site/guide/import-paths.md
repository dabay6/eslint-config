# `importPaths` — scope the import-shape rules

`dabay6/prefer-relative-import` and `dabay6/no-relative-parent-import` are wired in a
dedicated `dabay6/import-paths` config block, scoped by `files`. It defaults to
`['**/src/**']` — every `src` directory at any depth below your
`eslint.config.mjs`, which covers both a plain `src/` layout and a monorepo's
`apps/*/src` and `packages/*/src` — so build scripts, `vite.config.ts`, and
root-level config files are left alone.

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  importPaths: { files: ['**/src/**', 'tools/**'] },
});
```

Because the default pattern ends in `/**`, ESLint treats it as
*subdirectory-wide*: it scopes rules onto files another block already matches,
and never pulls a file type into the lint set on its own. Widening it to
`['**/*']` therefore restores the pre-v6 blast radius rather than adding new
files.

`dabay6/no-relative-parent-import` is only added to this block when the project
actually has an alias mechanism — `paths` in `tsconfig.json`/`jsconfig.json`, or
`imports` in package.json. Without one, `../` is the only specifier that can
work, and the rule (which has no autofix, and whose message tells you to use an
alias) would be unsatisfiable. This gate applies to the `withBase` wiring only:
the `typescript` preset still wires the rule unconditionally and repo-wide for
`.ts`/`.tsx` files, exactly as it did before v6 — so an alias-less TypeScript
project keeps the v5 behavior rather than gaining a new exemption.
