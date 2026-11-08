# dabay6/require-jsdoc-internal

Non-exported functions and methods, non-exported types, interfaces and `…Schema` consts, and plain
top-level consts and variables must have a JSDoc block comment. Internal code is read as often as
public code, and a one-line summary saves the next reader from working out what a helper is for.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** warn
- **Fixable:** no
- **Test files:** off

## Rule details

The rule reports a missing JSDoc block on internal "documentable" code: non-exported, or a private or
protected class method. Its public counterpart is
[`require-jsdoc-public`](./require-jsdoc-public.md), and between them every documentable declaration is
covered.

"Documentable" covers:

- a top-level `FunctionDeclaration`;
- a class `MethodDefinition` of kind `method` or `constructor`;
- a top-level `VariableDeclarator`, or a class `PropertyDefinition`, whose value is an arrow or function
  expression;
- a top-level type alias or interface;
- a top-level `…Schema` const.

Getters, setters, object-literal shorthand methods and function overload signatures are exempt.

Plain top-level consts and variables (not a schema, not a function) are always this rule's, whether
exported or not.

👎 Incorrect:

```ts
function h() {}
const helper = () => {};
class Svc {
  private p() {}
}
type Foo = { a: string };
export const MAX = 5;
```

👍 Correct:

```ts
/** doc */ function h() {}
/** doc */ const helper = () => {};
```

## Options

This rule has no options.

## History

New in v3. Extended in v4 to non-exported types, interfaces and `…Schema` consts, and to every plain
top-level const or variable. It is wired at `warn`, not `error`, to allow gradual adoption.
