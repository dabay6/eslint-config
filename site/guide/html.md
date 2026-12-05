# `withHtml` (opt-in, HTML/htmx)

Lints plain `.html` templates and `html` tagged-template literals. Standalone —
spread after your JS/TS preset:

```js
import dabay6, { withHtml } from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.react,
  ...withHtml(),
];
```

Fragment-safe by default: the document-structure rules (`require-doctype`,
`require-lang`, `require-title`) are off so htmx partials lint clean. Enable them on
full-page templates via `pageFiles`:

```js
...withHtml({ pageFiles: ['**/*.page.html'] }),
```

To also lint HTML inside `html` tagged templates in `.ts` files, pass
`templateFiles` (a reduced, structure-safe rule set applies there — one-attribute-
per-line is enforced on `.html` only, not inside template literals):

```js
...withHtml({ templateFiles: ['src/views/**/*.ts'] }),
```

`overrides` merges last (scoped to `**/*.html`). `@html-eslint` owns HTML formatting
on both surfaces — Biome does not touch `.html` or template-literal HTML.
