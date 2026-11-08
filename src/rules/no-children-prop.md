# dabay6/no-children-prop

Do not pass `children` as a JSX prop; nest children between the tags instead. Nesting is how JSX is
meant to be read, and it keeps the tree visible in the markup.

- **Presets:** `react`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

Any JSX attribute named `children` is reported, whatever its value.

👎 Incorrect:

```tsx
const x = <Foo children={bar} />;
const y = <Foo children="hi" />;
```

👍 Correct:

```tsx
const x = <Foo>{bar}</Foo>;
const y = <Foo bar={1} />;
```

## Options

This rule has no options.

## History

New in v4.
