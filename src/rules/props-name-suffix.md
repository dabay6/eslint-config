# dabay6/props-name-suffix

In a `*.props.ts` file, exported type and interface names must end in `Props`. The suffix makes a
component's props type recognizable wherever it is imported.

- **Presets:** `react`
- **Severity:** error
- **Fixable:** no
- **Test files:** off

## Rule details

The rule is active only in `*.props.ts` files. Every top-level exported type alias or interface whose
name does not end in `Props` is reported, whether it is exported directly or through an `export { … }`
list. Non-exported helper types are out of scope.

👎 Incorrect:

```ts
// foo.props.ts
export type Foo = { a: string };
```

👍 Correct:

```ts
// foo.props.ts
export type FooProps = { a: string };
```

## Options

This rule has no options.

## History

New in v4.
