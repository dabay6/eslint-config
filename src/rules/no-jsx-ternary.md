# dabay6/no-jsx-ternary

No ternary whose branches are JSX; use a `renderX` function with `if` guards. A conditional render
written as a ternary grows into nested ternaries that are hard to read, and a named function with early
returns keeps each branch on its own.

- **Presets:** `react`, `ink`, `preact`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A conditional expression is reported when either branch is a JSX element or fragment. A ternary between
plain values is not.

👎 Incorrect:

```tsx
const x = cond ? <div /> : <span />;
const y = cond ? <div /> : null;
```

👍 Correct:

```tsx
const renderStatus = () => {
  if (cond) {
    return <div />;
  }

  return <span />;
};

const label = cond ? 'a' : 'b';
```

## Options

This rule has no options.
