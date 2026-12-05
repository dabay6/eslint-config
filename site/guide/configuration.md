# Per-consumer configuration

The factories (`withBase` / `withTypescript` / `withReact`) accept typed,
JSDoc'd options so a project can tune the shared config without abandoning the
shared presets. All options are optional and backward-compatible — the defaults
preserve current behavior. The `dabay6.configs.*` presets are themselves
discoverable: they autocomplete with their documentation in your editor.

## `overrides` — arbitrary rule-severity changes

The universal, typed escape hatch. A rules map merged as the **final** config
block (`dabay6/overrides`), so it wins last (flat-config is last-wins):

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  overrides: {
    'id-length': 'off',
    '@typescript-eslint/no-non-null-assertion': 'warn',
  },
});
```

The option is typed (new in v9.1). It knows the options of every rule the package
bundles: ESLint's core rules, every plugin the factories register, and the
`dabay6/` rules. A known rule name autocompletes in your editor, and options of
the wrong shape are a type error. Any other rule name is accepted with any
options, so rules from plugins you add yourself still type-check, and so does a
whole `Linter.RulesRecord`, such as another plugin's `configs.recommended.rules`.
The types don't catch a misspelled rule name: ESLint rejects it when it loads the
config. `withHtml` and `withZod` type their `overrides` the same way.

The factory you call owns the final block, so `overrides` always lands strictly
last — after every other block (including `withReact`'s `componentLibrary`
block).

**Preset (one-liner) consumers** who need a one-off tweak just append a native
flat-config block after the spread (also last-wins), rather than switching to the
factory form:

```js
import dabay6 from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.typescript,
  { name: 'my-project/overrides', rules: { 'id-length': 'off' } },
];
```
