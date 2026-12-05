# Zod schema linting (opt-in)

```js
import dabay6, { withZod } from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  ...dabay6.configs.zod,            // Zod v4 (default)
  // ...withZod({ version: 3 }), // for a Zod v3 project
];
```
