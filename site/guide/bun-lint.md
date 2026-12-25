# Linting with `bun lint`

[`bun lint`](https://bun.com/docs/lint) is the linter built into Bun since 1.5. It reads your existing
`eslint.config.*`, so a project can lint with it and keep this config and all of its rules. It is much
faster, because it runs ESLint's and typescript-eslint's rules natively and checks types itself.

## Switch to it

1. Upgrade `@dabay6/eslint-config`, then install the Bun version your release was checked with, exactly:

   ```sh
   npm view @dabay6/eslint-config@<your version> devDependencies.bun
   npm install --save-dev --save-exact bun@<that version>
   ```

   The code on `main`, which this page follows, is checked with Bun 1.5.0. That can be ahead of the
   latest release.
2. Change the script. Beside [Biome](./biome), it becomes:

   ```json
   { "scripts": { "lint": "biome check . && bun lint" } }
   ```

3. If your code imports Bun's own modules, [turn on `bun`](#bun-imports).

Stay on that Bun version until a release of this package names a newer one. Bun's built-in rules change
with its releases, so another version can report different things.

**Keep `eslint` installed.** The config loads its plugins, Bun hands `.vue` and `.html` files to it, and
your editor goes on using it: Bun has no editor support.

## `bun: true` — imports of Bun's own modules {#bun-imports}

When ESLint runs on Node, as it usually does in an editor, `import-x/no-unresolved` reports `bun`,
`bun:test`, `bun:sqlite` and Bun's other modules. In a project that runs on Bun, accept them:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ bun: true, tsconfigRootDir: import.meta.dirname });
```

`withBase` and every factory built on it take the option. A preset (`dabay6.configs.typescript`) takes
none, so call its factory instead.

`bun lint` accepts these imports either way. So a project that runs on Node and lints only with
`bun lint` isn't told about a mistaken `bun:*` import.

### Built-in modules newer than Node 22

Under `bun lint` this config accepts the built-in modules of Node 22. ESLint on a newer Node also accepts
the ones added since. To accept another under both, add it to the rule's `ignore` list, and keep `^#`,
which `withTypescript` sets for `#` imports:

```js
export default withTypescript({
  overrides: { 'import-x/no-unresolved': ['error', { ignore: ['^#', '^node:newer$'] }] },
});
```

## What differs from ESLint

- **Your `lint` script.** Plain `bun lint` runs it when the project has one, once, even when it calls
  `bun lint` itself. `bun lint --no-script` lints directly.
- **`--cache` does nothing.** Every run lints every file.
- **Types** are checked as TypeScript 7.1 does, whatever `typescript` version is installed. A type-aware
  rule can differ from ESLint's for that reason.
- **Suppression comments.** Where the two linters differ on a rule, either one's `--fix` can delete an
  `eslint-disable` comment the other needs, because this config reports unused ones.

## When Bun can't run a rule

No rule this package turns on is known to need this. A rule you add yourself might, if it reads types in
a way Bun doesn't offer to JavaScript rules.

**Bun names a rule it skipped, and exits with code 2.** Leave the rule on, so your editor still shows it
and `bun lint --fix` keeps its suppression comments. Have Bun carry on, and run ESLint for that rule:

```json
{ "scripts": { "lint": "bun lint --allow-unsupported && eslint -c eslint.extra.config.mjs ." } }
```

`eslint.extra.config.mjs` turns on only that rule. Set `reportUnusedDisableDirectives` to `'off'` in it,
or ESLint reports every other rule's `eslint-disable` comments as unused, and `--fix` deletes them:

```js
import { parser } from 'typescript-eslint';

import local from './lint/local-plugin.js';

export default [
  {
    files: ['**/*.ts'],
    languageOptions: { parser, parserOptions: { projectService: true } },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    plugins: { local },
    rules: { 'local/typed': 'error' },
  },
];
```

**Bun stops with an error that names a rule.** Nothing was linted. Keep using ESLint until the rule or
Bun is fixed.

## What is checked

CI runs `bun lint` and ESLint over sample projects written to break the rules, one for each factory, on
Linux and Windows. It fails when they report different findings, or when `--fix` leaves different files.
macOS isn't checked. There are no known differences.
