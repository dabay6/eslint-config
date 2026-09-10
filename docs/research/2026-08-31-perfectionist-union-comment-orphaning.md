# `sort-union-types` / `sort-intersection-types` reorder members but leave leading comments behind

## Environment

| | |
|---|---|
| `eslint-plugin-perfectionist` | 5.11.0 |
| `eslint` | 10.9.1 |
| parser | `@typescript-eslint/parser` 8.62.1 |

## Summary

`sort-union-types` and `sort-intersection-types` move a member without its **leading** comment, so after
`--fix` every doc block describes a different member than it did before. The code still reads plausibly,
nothing errors, and the diff looks like a pure reorder — so the rot is invisible in review.

**Trailing** comments on the same rules are carried correctly, and the sibling `sort-object-types` carries
leading comments correctly. That contrast is what suggests this is an oversight in the union/intersection
path rather than intended behavior.

## Reproduction

`eslint.config.js`:

```js
import perfectionist from 'eslint-plugin-perfectionist';
import tseslint from 'typescript-eslint';

export default [
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { perfectionist },
    rules: {
      'perfectionist/sort-union-types': ['error', { type: 'alphabetical', order: 'asc' }],
      'perfectionist/sort-intersection-types': ['error', { type: 'alphabetical', order: 'asc' }],
      'perfectionist/sort-object-types': ['error', { type: 'alphabetical', order: 'asc' }],
    },
  },
];
```

### Input

```ts
export type Probe =
  /** ZEBRA member doc. */
  | { kind: 'zebra'; z: number }
  /** APPLE member doc. */
  | { a: number; kind: 'apple' };
```

### Actual after `eslint --fix`

```ts
export type Probe =
  /** ZEBRA member doc. */
  | { a: number; kind: 'apple' }     // <- apple, described as zebra
  /** APPLE member doc. */
  | { kind: 'zebra'; z: number };    // <- zebra, described as apple
```

### Expected

```ts
export type Probe =
  /** APPLE member doc. */
  | { a: number; kind: 'apple' }
  /** ZEBRA member doc. */
  | { kind: 'zebra'; z: number };
```

## Scope of the bug

Same config, same run. `sort-object-types` is included to show the contrast.

| Rule | Leading comment | Trailing comment |
|---|---|---|
| `sort-object-types` | carried correctly | — |
| `sort-union-types` | **orphaned** | carried correctly |
| `sort-intersection-types` | **orphaned** | carried correctly |

Leading `//` line comments are orphaned the same way as block comments. Placing the comment after the
operator (`| /** doc */ { … }`) does not help either — it is also left behind.

### A related mangling when the first member has no leading operator

```ts
// input
export type C =
  /** ZEBRA doc. */
  { kind: 'zebra' }
  /** APPLE doc. */
  | { kind: 'apple' };

// after --fix
export type C =
  { kind: 'apple' }
  /** APPLE doc. */
  | /** ZEBRA doc. */
  { kind: 'zebra' };
```

Here the fixer emits a comment *between* the `|` operator and its member, and drops the first member's
comment to a position where it now reads as the second member's.

## Why this is worth fixing rather than documenting

The failure is silent and semantically inverted, which makes it worse than a formatting bug. In our
codebase it shipped twice on discriminated unions, both times caught by human review rather than tooling —
in one case the "open the settings page" doc landed on the `{ kind: 'none' }` variant and "do nothing" on
`{ kind: 'openSettings' }`. Those variants exist separately precisely because confusing them causes a
visible wrong action.

The obvious user-side mitigation does not work either. "Write members in alphabetical order by discriminant"
is insufficient, because alphabetising keys *within* a member can move a non-discriminant key to the front
and change which member sorts first — e.g. `{ existingNodes: number; kind: 'shrink' }` sorts ahead of every
`{ kind: … }` member.

## Notes

Comment-carrying has been fixed for several other rules over time (#251 for elements generally, #402 for
`sort-decorators`, #635 for nested-type declaration comments, #748 and #752 for trailing/complex cases). This
looks like the same class of issue, still present for the two type-operand list rules.

---

## Status in this repository

This file is the bug report, written to be filed upstream as-is against
`azat-io/eslint-plugin-perfectionist` (its `bug-report.yml` template). It had not been filed at the time of
writing: the maintaining account here is an Enterprise Managed User, which cannot open issues on public
repositories outside its enterprise.

No upstream issue covered this as of 2026-08-31. The closest prior art is a series of comment-carrying fixes
for other rules — upstream #251, #402, #635, #748, #752 — none of which reached the union/intersection path.

Meanwhile `dabay6/no-union-member-comment` reports the pattern locally so the rot cannot ship silently. That
rule is a **stopgap**: retire it, and this document, once a perfectionist release carries leading comments
with union and intersection members. It has no autofix precisely so that retiring it costs nothing.

Tracked as issue #71.
