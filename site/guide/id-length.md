# `idLength` — tune the `id-length` rule

`exceptions` are concatenated onto the defaults
(`['_', 'a', 'b', 'e', 'g', 'i', 'r']`); `min` overrides the default of `2`:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  idLength: { exceptions: ['x', 'y', 'z'], min: 3 },
});
```
