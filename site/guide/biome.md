# Using a formatter (Biome)

If your project uses Biome for formatting, disable the
`@stylistic/*` rules the formatter owns so the two tools don't fight over
indentation, quotes, line width, and spacing. Two equivalent ways:

**Preset consumers** — append `biomeCompat` after the preset (flat-config is
last-wins):

```js
import dabay6 from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.biomeCompat,
];
```

**Factory consumers** — pass `formatter: 'biome'`:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ formatter: 'biome' });
```

Both disable the same set of formatter-owned rules. Rules that are stylistic but
not formatter-owned (`@stylistic/spaced-comment`,
`@stylistic/padding-line-between-statements`,
`@stylistic/lines-between-class-members`, `@stylistic/no-floating-decimal`) stay
enabled.

For a Biome config to pair with this one, see
[`@dabay6/biome-config`](https://github.com/dabay6/biome-config).

## What is checked

A test in this repository runs Biome with `@dabay6/biome-config` and ESLint with these presets over
badly formatted sample files, TypeScript (`node` preset), React (`react`) and the `<script>` block of
Vue files (`vue`), and fixes them in turn the way `biome check --write && eslint --fix` does. It fails
when the two never settle, when either still reports something once they have, or when a suppression
comment is lost. It checks the Biome and `@dabay6/biome-config` versions this repository's
`package.json` installs; Biome doesn't format HTML files or Vue templates unless its experimental HTML
formatter is on, so neither is covered.

## Known clashes

### A `eslint-disable-next-line` comment above code Biome re-wraps

When Biome wraps a long statement, the code the comment was for can move to a later line. The comment
then covers nothing, so `eslint --fix` deletes it as unused, and the error it hid comes back:

```ts
// eslint-disable-next-line id-length -- the search page's own key
const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'all', highlight: true };
```

No setting removes this: keeping the comment would still leave `q` uncovered once it moves. Suppress
around the statement instead, which still covers it however Biome wraps it:

```ts
/* eslint-disable id-length -- the search page's own key */
const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'all', highlight: true };
/* eslint-enable id-length */
```
