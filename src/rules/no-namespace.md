# dabay6/no-namespace

Forbid namespace imports (`import * as X`), except type-only `import type * as X`. A namespace import
pulls in a whole module object, which defeats tree-shaking and hides which names a file actually uses.

- **Presets:** `base`, `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** warn
- **Fixable:** no
- **Test files:** on

## Rule details

A namespace import is reported unless it is type-only. A type-only namespace import is erased at
compile time, so no runtime namespace object exists and the tree-shaking reason doesn't apply. That
exempts the `typeof import('x')` idiom, such as vitest's `importOriginal<typeof import('x')>()`, without
an `eslint-disable`.

👎 Incorrect:

```ts
import * as X from 'x';
import Y, * as Z from 'y';
```

👍 Correct:

```ts
import type * as X from 'x';
import { a } from 'x';
import D from 'x';
```

## Options

This rule has no options.

## History

New in v4.1. It replaces the stock `import-x/no-namespace` in the `base` block, with the same `warn`
severity and the same JavaScript and TypeScript scope.
