# dabay6/type-file-in-types-folder

A `*.type.ts` file must live under a `types/` folder (any depth). Types then sit in a known place next
to the code that uses them.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A file ending in `.type.ts` is reported once when no folder in its path, relative to the working
directory, is named `types`. Grouping subfolders below `types/` (`types/math/`) are fine. Other files
are not checked.

👎 Incorrect:

```ts
// src/components/foo.type.ts
export type Foo = string;
```

👍 Correct:

```ts
// src/types/foo.type.ts or src/types/math/foo.type.ts
export type Foo = string;
```

## Options

This rule has no options.

## History

New in v4.
