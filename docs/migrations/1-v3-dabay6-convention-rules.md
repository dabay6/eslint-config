# Migration: v3 dabay6-convention rules

**Package version:** 3.0.0  
**Breaking change type:** New lint errors + rule rename

---

## Rule rename: `no-exported-type-outside-type-file` → `no-type-outside-type-file`

The rule previously named `dabay6/no-exported-type-outside-type-file` has been
renamed to `dabay6/no-type-outside-type-file`. If you explicitly reference the
old name in an `eslint-disable` comment or a per-rule override, update it:

```diff
- // eslint-disable-next-line dabay6/no-exported-type-outside-type-file
+ // eslint-disable-next-line dabay6/no-type-outside-type-file
```

```diff
- 'dabay6/no-exported-type-outside-type-file': 'off',
+ 'dabay6/no-type-outside-type-file': 'off',
```

---

## New errors consumers will see on upgrade

### `dabay6/no-inline-object-type` (extended — was error, stays error)

Now also fires when an inline object literal appears in a **type annotation**
position (variable type, parameter type, return type). Previously it only fired
in casts (`as { … }`) and generic type arguments.

**Fix:** Extract the inline literal to a named type in a `*.type.ts` file.

```ts
// Before (now flagged):
function process(opts: { timeout: number }): { ok: boolean } { … }

// After:
import type { ProcessOptions, ProcessResult } from './process.type.ts';
function process(opts: ProcessOptions): ProcessResult { … }
```

### `dabay6/no-type-outside-type-file` (extended — was error, stays error)

Now fires for **any** top-level named type or interface in a non-`*.type.ts`
file, not only exported ones. Unexported `type` aliases and `interface`
declarations are now also flagged.

**Fix:** Move all top-level type and interface declarations to a `*.type.ts`
file. `.d.ts` and `.props.ts` filenames are exempt.

### `dabay6/no-relative-parent-import` (new — error)

Fires on any static `../` parent-relative import or re-export. Dynamic
`import('../…')` expressions are exempt.

**Fix:** Replace `../` imports with a configured TypeScript path alias.

```ts
// Before (now flagged):
import { helper } from '../lib/helper.js';

// After (using a path alias configured in tsconfig.json):
import { helper } from '@/lib/helper.js';
```

### `dabay6/require-jsdoc-public` (new — error)

Fires on every exported function, exported arrow-function constant, or
public class method that is missing a JSDoc block comment.

**Fix:** Add a `/** … */` JSDoc comment above each flagged declaration.

### `dabay6/require-jsdoc-internal` (new — **warn**, not error)

Fires on every non-exported function, non-exported arrow-function constant,
or private/protected class method that is missing a JSDoc block comment.
Wired at `warn` so teams can adopt incrementally.

**Fix:** Add a `/** … */` JSDoc comment above each flagged declaration, or
suppress individual warnings while rolling out coverage.

---

## Exempt patterns (no action required)

- Test files (`**/__tests__/**`, `**/*.test.*`, `**/*.e2e.*`): `no-inline-object-type`,
  `no-type-outside-type-file`, `require-jsdoc-public`, and `require-jsdoc-internal`
  are all **off** in test files. `no-relative-parent-import` remains on.
- `.d.ts` and `.props.ts` files: exempt from `no-type-outside-type-file`.
- Getters, setters, object-literal shorthand methods, and function overload
  signatures: exempt from both JSDoc rules.

---

## Upgrade checklist

1. Update any `eslint-disable` comments or per-rule overrides that reference
   `dabay6/no-exported-type-outside-type-file` to use `dabay6/no-type-outside-type-file`.
2. Run `eslint .` and work through the new errors:
   - Move inline object types in annotations to named types.
   - Move unexported types/interfaces to `*.type.ts` files.
   - Replace `../` imports with path aliases.
   - Add JSDoc to public/internal functions (treat `require-jsdoc-internal`
     warnings as a backlog item unless your team requires zero warnings).
