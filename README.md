# @hsp-direct-llc/eslint-config

Shared ESLint flat-config + custom rules for HSP Node projects.

## Usage

### Install

Add a `.npmrc` to your project root to point the `@hsp-direct-llc` scope at the GitHub Packages registry:

```ini
@hsp-direct-llc:registry=https://npm.pkg.github.com
```

You will also need a GitHub personal access token (PAT) or `GH_TOKEN` with the `read:packages` scope set as the `NODE_AUTH_TOKEN` environment variable (or configured in your `~/.npmrc`).

Then install:

```sh
npm i -D @hsp-direct-llc/eslint-config eslint
```

### Preset one-liner (TypeScript projects)

```js
// eslint.config.mjs
import hsp from '@hsp-direct-llc/eslint-config';

export default [...hsp.configs.typescript];
```

### Factory path (non-standard layout / scoped import groups)

```js
import { withTypescript } from '@hsp-direct-llc/eslint-config';

export default withTypescript({
  tsconfigRootDir: import.meta.dirname,
  namedGroups: [{ name: 'myscope', patterns: ['^@myscope/.+'], position: 'internal' }],
});
```

Named groups with `position: 'internal'` sort in the order they appear in the `namedGroups` array — for example, to place an `hsp` cluster before an `enterprise` cluster, list `hsp` before `enterprise`.

### Available presets

| Preset | Description |
|--------|-------------|
| `hsp.configs.base` | JS/TS-agnostic rules (import order, unicorn, stylistic, perfectionist) |
| `hsp.configs.typescript` | Extends `base` with typed TypeScript rules and the three HSP custom rules |
| `hsp.configs.react` | Extends `typescript` with React, jest-dom, and testing-library rules |
| `hsp.configs.tailwind` | Adds `eslint-plugin-tailwindcss` (opt-in; keep separate from React) |

Use `withReact({ componentLibrary: true })` to disable `react-refresh/only-export-components` for internal component library packages that are not direct HMR entry points.
