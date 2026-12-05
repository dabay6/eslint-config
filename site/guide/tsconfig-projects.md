# `testFiles.project` / `projectOverrides` — secondary tsconfig projects

Both scope a **secondary** `parserOptions.project` to a file subset, for
consumers whose test files (or some other slice, e.g. `vite-plugins/**/*.ts`)
are covered by a different `tsconfig*.json` than the main
`project: './tsconfig.json'`. Each `project` path is resolved relative to
`tsconfigRootDir` — same resolution as the main block.

Both options target **TypeScript** files: a glob that also matches `.js`/`.mjs`
files will set `parserOptions.project` on them, but those files keep the
default (non-type-aware) parser, so the project is effectively ignored for
them. Scope override globs to `.ts`/`.tsx` (e.g. `vite-plugins/**/*.ts`, not
`vite-plugins/**`).

> **Gotcha:** the tsconfig named by `project` (or an override's `project`)
> must `include` every file its globs match — `testFiles.globs` for
> `testFiles.project`, `files` for each `projectOverrides` entry. A
> matched-but-not-included file makes typescript-eslint throw a hard parse
> error, not a warning.

`testFiles.project` scopes to the config's own computed test-file globs (the
defaults plus any `testFiles.globs`), so you don't restate them:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  testFiles: { project: 'tsconfig.spec.json' },
});
```

`projectOverrides` takes arbitrary `{ files, project }` entries for any other
file subset (e.g. a Vite config folder that isn't part of the main tsconfig's
`include`):

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  projectOverrides: [{ files: ['vite-plugins/**/*.ts'], project: 'tsconfig.node.json' }],
});
```

Both are optional and additive — a file matching neither keeps the main
`./tsconfig.json`. `projectOverrides` blocks are emitted after the
`testFiles.project` block, so an explicit override wins for a file that
matches both.
