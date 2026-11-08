# dabay6/no-type-outside-type-file

Any top-level named type or interface must live in a `*.type.ts` file. Keeping types in their own files
makes them easy to find and to import with `import type`, and keeps component and utility files about
behaviour.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** off

## Rule details

Every top-level `type` or `interface` declaration is reported, exported or not, in any file except:

- `*.type.ts`, the target;
- `*.schema.ts`, for the type inferred from the schema (`z.infer`);
- `*.props.ts`, the React props convention;
- declaration files, `*.d.ts`, `*.d.mts` and `*.d.cts`.

Re-exports (`export type { X } from '…'`) are never reported, so barrel files stay legal. Declarations
that are not top-level are out of scope.

👎 Incorrect:

```ts
// helpers.ts
export type A = string;
```

```ts
// service.ts
interface B {
  x: number;
}
export { B };
```

👍 Correct:

```ts
// types/a.type.ts
export type A = string;
```

## Options

This rule has no options.

## History

New in v3, as `no-exported-type-outside-type-file`. Extended in v3 from exported types only to any
top-level named type or interface, and renamed.
