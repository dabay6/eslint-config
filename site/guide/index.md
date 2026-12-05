# Install and set up

## Install

```sh
npm i -D @dabay6/eslint-config eslint
```

> **ESLint 10.4 or later required (v9.0.0+).** This package requires ESLint 10.4
> (`peerDependencies: "eslint": ">=10.4 <11"`): v9.0.0 raised the floor from 10.0
> for the `.gitignore` support, which uses ESLint's own `includeIgnoreFile`. ESLint 9
> support was dropped in v2.0.0 (breaking change). If you are still on ESLint 9, pin
> `@dabay6/eslint-config@^1`.

## Preset one-liner (TypeScript projects)

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript];
```

## Factory path (non-standard layout / scoped import groups)

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  tsconfigRootDir: import.meta.dirname,
  namedGroups: [{ name: 'myscope', patterns: ['^@myscope/.+'], position: 'internal' }],
});
```

Named groups with `position: 'internal'` sort in the order they appear in the `namedGroups` array — for example, to place an `dabay6` cluster before an `enterprise` cluster, list `dabay6` before `enterprise`.
