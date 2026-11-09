# dabay6/require-jsdoc-public

Exported functions, public class methods, exported types and interfaces, and exported `…Schema` consts
must have a JSDoc block comment. Exported code is what other modules and editors see, and the JSDoc is
what IntelliSense shows them.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** off

## Rule details

The rule reports a missing JSDoc block on public "documentable" code: exported, or a public class
method. Its internal counterpart is [`require-jsdoc-internal`](./require-jsdoc-internal.md), which
lists what "documentable" covers and what is exempt. Plain consts and variables are always
`require-jsdoc-internal`'s, even when exported.

👎 Incorrect:

```ts
export function f() {}
export const g = () => {};
class Svc {
  foo() {}
}
export type Foo = { a: string };
export const FooSchema = z.object({});
```

👍 Correct:

```ts
/** Formats the user's display name. */
export function f() {}
```

## Options

This rule has no options.

## History

New in v3. Extended in v4 to exported types, interfaces and `…Schema` consts.
