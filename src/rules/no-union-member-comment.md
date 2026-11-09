# dabay6/no-union-member-comment

No leading comment on an inline union or intersection member; use a named type or a trailing comment.
`perfectionist` sorting reorders the members and leaves their leading comments behind, so after
`--fix` each comment describes a different member than the one it was written for.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** off

## Rule details

`perfectionist/sort-union-types` and `perfectionist/sort-intersection-types` reorder members without
carrying their leading comments. Nothing fails, and the diff reads as a pure reorder, which is what
makes the drift invisible in review. The rule reports a leading block or line comment on any member,
including one written after the `|` or `&`.

A union that is already in sorted order is not safe either, so the rule doesn't check for it: sorting
keys within a member can change which member sorts first, so a union that looks ordered today reorders
silently when a member or a key is added.

Tooling directives (`// eslint-disable-next-line`, `// @ts-expect-error` and the like) are not
documentation and are exempt: a directive has to sit next to the line it targets.

👎 Incorrect:

```ts
export type Probe =
  /** ZEBRA member doc. */
  | { kind: 'zebra'; z: number }
  /** APPLE member doc. */
  | { a: number; kind: 'apple' };
```

👍 Correct:

```ts
/** A zebra probe. */
type ZebraProbe = { kind: 'zebra'; z: number };

/** An apple probe. */
type AppleProbe = { a: number; kind: 'apple' };

export type Probe = AppleProbe | ZebraProbe;
```

```ts
export type Probe =
  | { kind: 'zebra'; z: number } // ZEBRA member doc.
  | { a: number; kind: 'apple' }; // APPLE member doc.
```

A named type's own JSDoc travels with its declaration, and a trailing comment is carried correctly by
the sort.

## Options

This rule has no options.
