# `testFiles` — extend the test-file exemptions

Add extra test-file `globs` (appended to the defaults —
`**/__tests__/**/*.{ts,tsx}`, `**/*.test.{ts,tsx}`, `**/*.e2e.{ts,tsx}`) and
extra rule names to turn `off` in test files:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  testFiles: {
    globs: ['**/*.spec.ts'],
    off: ['@typescript-eslint/no-magic-numbers'],
  },
});
```

**Preset consumers** — spread the zero-config `relaxTests` block after the
preset. It is scoped to the default test globs and turns off a fixed set of
rules that are noisy in tests (`id-length` and the `no-unsafe-*` family):

```js
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, ...dabay6.configs.relaxTests];
```
