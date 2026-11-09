# dabay6/schema-file-in-schemas-folder

A `*.schema.ts` file must live under a `schemas/` folder (any depth). Schemas then sit in a known place
in every feature, apart from the components and services that use them.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A file ending in `.schema.ts` is reported once when no folder in its path, relative to the working
directory, is named `schemas`. Grouping subfolders below `schemas/` are fine. Other files are not
checked.

👎 Incorrect:

```ts
// src/core/foo.schema.ts
export const FooSchema = z.object({});
```

👍 Correct:

```ts
// src/schemas/foo.schema.ts, src/schemas/task/foo.schema.ts or src/core/schemas/foo.schema.ts
export const FooSchema = z.object({});
```

## Options

This rule has no options.
