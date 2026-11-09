# dabay6/no-inferred-type-from-private-schema

An exported type inferred from a Zod schema (`z.infer<typeof xSchema>`) must come from an exported
schema. Exporting the type but not the schema hands consumers a type they can't validate against.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** off

## Rule details

The rule reports an exported type alias built from `z.infer`, `z.input` or `z.output` over `typeof` a
schema declared in the same file that is not exported, either directly or through an `export { … }`
list. A non-exported inferred type, and a schema imported from another module, are not checked.

👎 Incorrect:

```ts
// foo.schema.ts
const FooSchema = z.object({});
export type Foo = z.infer<typeof FooSchema>;
```

👍 Correct:

```ts
// foo.schema.ts
export const FooSchema = z.object({});
export type Foo = z.infer<typeof FooSchema>;
```

```ts
// foo.schema.ts: a private helper with a private type is fine
const HelperSchema = z.object({});
type Helper = z.infer<typeof HelperSchema>;
```

## Options

This rule has no options.
