# dabay6/no-schema-outside-schema-file

A Zod `…Schema` const must live in its own `*.schema.ts` file. Schemas then sit where readers look for
them, one per file, next to the type inferred from them.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** off

## Rule details

In any file that is not `*.schema.ts`, a top-level exported const whose name ends in `Schema` is
reported, whether it is exported inline or through an `export { … }` list. Non-exported consts are out
of scope, matching how [`schema-one-per-file`](./schema-one-per-file.md) counts only exported schemas;
this rule is its inverse.

👎 Incorrect:

```ts
// foo.ts
export const FooSchema = z.object({});
```

```ts
// foo.ts
const FooSchema = z.object({});
export { FooSchema };
```

👍 Correct:

```ts
// foo.schema.ts
export const FooSchema = z.object({});
```

## Options

This rule has no options.

## History

New in v4.
