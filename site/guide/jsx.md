# JSX presets: React, Ink, Preact

`withReact`, `withInk`, and `withPreact` all share one set of JSX hygiene rules
(the `@stylistic/jsx-*` rules, `dabay6/no-jsx-ternary`, and
`perfectionist/sort-jsx-props`), then add framework-specific pieces:

```js
// Ink CLI (React for the terminal): Node env, no react-refresh, no DOM testing-library.
import { withInk } from '@dabay6/eslint-config';

export default withInk({ tsconfigRootDir: import.meta.dirname });
```

```js
// Preact app: browser env, DOM testing-library, fast-refresh (Prefresh) hygiene.
import { withPreact } from '@dabay6/eslint-config';

export default withPreact({ tsconfigRootDir: import.meta.dirname });
```

- **`withInk`** hoists `react`/`ink` imports and drops the browser-only bits
  (`react-refresh`, testing-library DOM). Ink tests use `ink-testing-library`,
  which has no ESLint plugin, so only the standard test-file exemptions apply.
- **`withPreact`** hoists `preact` imports, wires the framework-agnostic
  testing-library **DOM** rules (not the React set), and keeps
  `react-refresh/only-export-components` (Prefresh uses the same export
  constraint) — disable it for component libraries with
  `withPreact({ componentLibrary: true })`.
