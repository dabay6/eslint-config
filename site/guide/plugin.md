# Using the rules without the presets

To turn on individual `dabay6/` rules in your own config, without the presets,
import the rules-only plugin from the `/plugin` subpath:

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config/plugin';

export default [
  {
    plugins: { dabay6 },
    rules: { 'dabay6/no-namespace': 'error' },
  },
];
```

It is the same plugin object the presets register, so you can mix it with
`dabay6.configs.*` without a `Cannot redefine plugin` error. Its TypeScript
types need `moduleResolution` set to `node16`, `nodenext` or `bundler`. The
older `node` (`node10`) resolution ignores `exports` and cannot see the subpath.
