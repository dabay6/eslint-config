# dabay6/no-inline-object-type

No inline object type literals in casts, generic arguments, type annotations, or nested inside a type
or interface body. A shape written out inline can't be reused, and the same shape written in two places
drifts apart. Give it a name instead.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue` (also every `**/*.vue` file in `vue`, including test files)
- **Severity:** error
- **Fixable:** autofix
- **Test files:** off

## Rule details

The rule reports two kinds of inline object type literal:

- `inline`: a literal in a value position: a type assertion (`as` or `<…>`), a generic type argument,
  or a variable, parameter or return annotation. The remedy is a named type in its own `.type.ts`
  file, imported with `import type`.
- `nested`: a literal nested inside a type or interface body: a property, index, method, or call or
  construct signature, a mapped-type value, or a function-type return (`type F = () => { a: number }`).
  The remedy is a named type, which may be a non-exported sibling in the same file.

Utility types with no custom shape (`Record<string, unknown>`, `Array<string>`, `Partial<User>`) are
fine. An object literal inside them (`Array<{ id: string }>`) is still reported.

👎 Incorrect:

```ts
const x = JSON.parse(s) as { schemaVersion?: unknown };
const loc = useLocation<{ id: string }>();
let parsed: { mcpServers: Record<string, unknown> };
```

```ts
export type RawIssueRow = {
  assignees: { login: string }[];
  author: { login: string };
  labels: { color: string; name: string }[];
};
```

👍 Correct:

```ts
import type { LoginState } from './types/login-state.type';

const state = location.state as LoginState;
```

```ts
/** One row of the raw issue query result. */
export type RawIssueRow = {
  assignees: Actor[];
  author: Actor;
  labels: Label[];
};

/** A GitHub account referenced by an issue. */
type Actor = { login: string };

/** A label attached to an issue. */
type Label = { color: string; name: string };
```

Note the layout: the exported type comes first and the helpers after. Type aliases hoist, and
`perfectionist/sort-modules` requires exports to precede non-exports. Helper types need a JSDoc block,
or [`require-jsdoc-internal`](./require-jsdoc-internal.md) warns.

Two things are deliberately not reported. A literal that is the alias body has nothing to extract, so
`type Rows = { id: string }[]` and inline discriminated unions (`type Msg = { kind: 'a' } | { kind: 'b' }`)
stay legal. And only the outermost literal of a nest is reported: `{ a: { b: number } }` is one problem,
not two; run the rule again after extracting to catch the inner shape.

Declaration files (`.d.ts`, `.d.mts`, `.d.cts`) are exempt: ambient and vendor declarations carry inline
shapes legitimately.

### What the autofix does

Only `nested` reports are fixed, and only in `*.type.ts`, `*.props.ts` and `*.schema.ts` files. The fix
hoists a property-signature shape into a non-exported named type in the same file and replaces the
literal with its name. Shapes it can't name confidently, and every `inline` report, are left to you: the
`inline` remedy is a new file, which an ESLint fix can't create.

## Options

This rule has no options.

## History

- v3: extended to type annotation positions (variable, parameter and return types), in addition to
  casts and generic arguments.
- v5 (breaking): extended to object shapes nested inside a type or interface body, reported under the
  separate `nested` message. Before v5 all of those positions were exempt. This depends on the v5
  relaxation of [`one-type-per-type-file`](./one-type-per-type-file.md): without it the extracted helper
  would itself be an error.
