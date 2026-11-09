# dabay6/descriptive-generic-name

Type-parameter names must be descriptive PascalCase, conventionally `T`-prefixed (`TData`, `TContext`),
not bare single letters. A name like `T` or `K` says nothing about what the parameter holds, and the
reader has to find every use to work it out.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** suggestions
- **Test files:** on

## Rule details

The rule checks the type parameters of functions, classes, type aliases and interfaces against a
pattern, `^T[A-Z][A-Za-z]+$` by default.

👎 Incorrect:

```ts
function f<T>() {}
class C<K> {}
type X<Foo> = Foo;
interface I<V> {
  value: V;
}
```

👍 Correct:

```ts
function f<TData>() {}
type Box<TValue> = TValue[];
class C<TContext> {}
```

When ESLint can resolve every use of the parameter in its scope, the rule offers a rename suggestion
(`T` to `TData`, for example). The suggestion always targets the default `T`-prefixed convention, even
when a custom `pattern` is configured, so it may not match a non-default `pattern`.

## Options

- `pattern` (string, default `^T[A-Z][A-Za-z]+$`): the regular expression a name must match.
- `allow` (string array, default `[]`): exact names to exempt.

```js
'dabay6/descriptive-generic-name': ['error', { allow: ['T'], pattern: '^T[A-Z][A-Za-z]+$' }],
```
