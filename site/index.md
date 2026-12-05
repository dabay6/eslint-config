---
layout: home

hero:
  name: '@dabay6/eslint-config'
  text: Shared ESLint flat config and type-hygiene rules
  tagline: Presets for TypeScript, React, Ink, Preact and Vue projects, and the custom dabay6/ rules they turn on.
  actions:
    - theme: brand
      text: Get started
      link: /guide/
    - theme: alt
      text: Rules
      link: /rules/
---

## Install

```sh
npm i -D @dabay6/eslint-config eslint
```

## Use

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript];
```
