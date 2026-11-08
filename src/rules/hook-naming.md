# dabay6/hook-naming

A `*.hook.ts` filename must not start with the redundant `use` prefix, and every exported hook must be
`use`-prefixed. The `.hook.ts` suffix already says the file holds a hook, and the `use` prefix is how
React and its lint rules recognize one.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

The rule is active only in `*.hook.ts` and `*.hook.tsx` files. It reports a filename stem that starts
with `use` (`useAuth.hook.ts` or `use-auth.hook.ts` should be `auth.hook.ts`), and every top-level
exported function, or exported arrow or function const, whose name is not `use`-prefixed. Exports that
are not functions (types, constants) are not checked.

👎 Incorrect:

```ts
// use-auth.hook.ts
export const useAuth = () => {};
```

```ts
// auth.hook.ts
export function getAuth() {}
```

👍 Correct:

```ts
// auth.hook.ts
export const useAuth = () => {};
```

## Options

This rule has no options.

## History

New in v4.
