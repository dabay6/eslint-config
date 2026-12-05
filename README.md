# @dabay6/eslint-config

Shared ESLint flat-config + custom rules for dabay6 Node projects.

**Documentation: <https://dabay6.github.io/eslint-config/>.** The
[Guide](https://dabay6.github.io/eslint-config/guide/) covers installing, the presets and every
option; [Rules](https://dabay6.github.io/eslint-config/rules/) has a page for each custom `dabay6/`
rule.

## Install

```sh
npm i -D @dabay6/eslint-config eslint
```

ESLint 10.4 or later is required.

## Use

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript];
```
