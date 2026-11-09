# dabay6/named-hook-return-type

A `useX` hook's return type must be a named type, not an inline object literal. A hook's result is
usually consumed in several places, and a named type gives those places one thing to import.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

The rule checks functions and arrow functions whose name starts with `use` followed by an upper-case
letter, and reports an explicit return type that is an object type literal. A hook with no return type
annotation, and a function that isn't a hook, are not checked.

👎 Incorrect:

```ts
function useFoo(): { url: string } {
  return { url: '' };
}

const useBar = (): { a: number } => ({ a: 1 });
```

👍 Correct:

```ts
function useFoo(): UseFooResult {
  return x;
}

const useBar = (): UseBarResult => x;
```

## Options

This rule has no options.
