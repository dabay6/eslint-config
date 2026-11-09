# dabay6/dts-in-typings

Ambient `.d.ts` files must live in a `typings/` directory. Global augmentations (`Window`,
`ImportMetaEnv`, custom events) then sit in one known place, apart from the importable `.type.ts`
files in `types/`.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A file whose name ends in `.d.ts` is reported once when its path has no `typings/` folder. Other files
are not checked.

👎 Incorrect:

```ts
// src/types/env.d.ts
declare const x: number;
```

👍 Correct:

```ts
// src/typings/env.d.ts
export type X = string;
```

## Options

This rule has no options.
