# dabay6/one-type-per-type-file

A `*.type.ts` file exports at most one type; non-exported helper types are unlimited. One exported type
per file makes each type easy to find by its filename.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

In a `*.type.ts` file, every exported type alias or interface after the first is reported, whether it
is exported directly (`export type X = …`) or through a specifier list (`type X = …; export type { X };`).
Non-exported helper types don't count, which is what lets
[`no-inline-object-type`](./no-inline-object-type.md) ask for a nested shape to be extracted into the
same file.

👎 Incorrect:

```ts
// thing.type.ts
export type A = string;
export type B = number;
```

👍 Correct:

```ts
// thing.type.ts
type Login = { login: string };
export type A = { a: Login };
```

## Options

This rule has no options.

## History

Relaxed in v5 (breaking) from "at most one declaration" to "at most one exported declaration".
Non-exported helper types became unlimited, which makes the `no-inline-object-type` extraction legal. A
second export is still reported.
