# `unsafe` — the `no-unsafe-*` family toggle

`@typescript-eslint`'s `no-unsafe-*` family (argument, assignment, call,
member-access, return) can be noisy in projects that lean on `any` at trust
boundaries. Turn the whole family off with one flag (defaults to `true`):

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ unsafe: false });
```

**Preset consumers** — spread the equivalent `disableUnsafe` block after the
preset (last-wins):

```js
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, ...dabay6.configs.disableUnsafe];
```

Both drive off the same canonical rule list, so they never drift apart. Because
the option's block is placed before `overrides`, you can still re-enable an
individual rule via `overrides`.
