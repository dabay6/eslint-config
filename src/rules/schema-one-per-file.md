# dabay6/schema-one-per-file

A `*.schema.ts` file declares at most one `…Schema`. One schema per file makes each schema easy to
find by its filename; the file may also export the type inferred from it.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

In a `*.schema.ts` file, every exported const whose name ends in `Schema` after the first is reported,
including a second declarator in the same `const`. The inferred `type` alias doesn't count. Other files
are not checked here; [`no-schema-outside-schema-file`](./no-schema-outside-schema-file.md) covers
them.

👎 Incorrect:

```ts
// foo.schema.ts
export const FooSchema = makeSchema();
export const BarSchema = makeSchema();
```

👍 Correct:

```ts
// foo.schema.ts
export const FooSchema = makeSchema();
export type Foo = z.infer<typeof FooSchema>;
```

## Options

This rule has no options.
