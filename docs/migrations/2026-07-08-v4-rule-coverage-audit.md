# Migration: v4 rule-coverage audit rules

**Package version:** 4.0.0
**Breaking change type:** New lint errors + new stock-rule configuration
**Related issues:** #30, #32, #33, #34

---

## New errors consumers will see on upgrade

### `dabay6/no-children-prop` (new — error, React only) — #33

Fires on any JSX attribute named `children`. `React.createElement` and JSX both
support passing `children` as a prop, but dabay6 convention nests children between
the tags for readability.

**Fix:** Nest children between the opening and closing tags instead of passing
a `children` prop.

```tsx
// Before (now flagged):
<Panel children={<Content />} />

// After:
<Panel>
  <Content />
</Panel>
```

### `dabay6/no-schema-outside-schema-file` (new — error) — #34

Fires on a top-level exported `…Schema` const (a Zod schema, by naming
convention) declared in any file that is not `*.schema.ts`. The inverse of the
existing `dabay6/schema-one-per-file` rule. Off in test files.

**Fix:** Move the schema const into its own `*.schema.ts` file.

```ts
// Before (now flagged, e.g. in user.ts):
export const UserSchema = z.object({ id: z.string() });

// After (moved to user.schema.ts):
export const UserSchema = z.object({ id: z.string() });
```

### `dabay6/type-file-in-types-folder` (new — error) — #34

Fires once per `*.type.ts` file whose path does not include a `types/` segment
at any depth. Grouping subfolders (`types/math/`, `types/literals/`) are
allowed — only the `types/` ancestor segment is required.

**Fix:** Move the `*.type.ts` file under a `types/` directory.

```
// Before (now flagged):
src/lib/user.type.ts

// After:
src/lib/types/user.type.ts
```

### `dabay6/hook-naming` (new — error) — #34

Active only in `*.hook.ts` files. Fires in two cases:

- the filename stem (before `.hook.ts`) starts with the redundant `use`
  prefix (`useAuth.hook.ts` / `use-auth.hook.ts`) — the `.hook.ts` suffix
  already marks the file as a hook.
- a top-level exported function, or an exported arrow/function const, is not
  `use`-prefixed.

Non-function exports (types, constants) in a `.hook.ts` file are not checked.

**Fix:** Drop the redundant `use` prefix from the filename, and ensure every
exported hook function is `use`-prefixed.

```
// Before (filename flagged):
src/hooks/useAuth.hook.ts

// After:
src/hooks/auth.hook.ts
```

```ts
// Before (export flagged):
export function auth() { … }

// After:
export function useAuth() { … }
```

### `dabay6/props-name-suffix` (new — error, React only) — #34

Active only in `*.props.ts` files. Fires on a top-level exported `type` or
`interface` whose name does not end in `Props`. Non-exported helper types in
the same file are out of scope.

**Fix:** Rename the exported type/interface to end in `Props`.

```ts
// Before (now flagged, in button.props.ts):
export type ButtonOptions = { … };

// After:
export type ButtonProps = { … };
```

### `dabay6/require-jsdoc-public` / `dabay6/require-jsdoc-internal` (extended) — #30

"Documentable" now additionally covers top-level `TSTypeAliasDeclaration`,
`TSInterfaceDeclaration`, and top-level `…Schema` consts, on top of the
existing function/method coverage:

| Declaration class | Exported / public | Not exported |
|---|---|---|
| Function, class method | `require-jsdoc-public` (error) | `require-jsdoc-internal` (warn) |
| Type alias, interface, `…Schema` const | `require-jsdoc-public` (error) | `require-jsdoc-internal` (warn) |
| Plain top-level const/variable (non-schema, non-function) | `require-jsdoc-internal` (warn), regardless of export | `require-jsdoc-internal` (warn), regardless of export |

Off in test files (same exemption as before).

**Fix:** Add a `/** … */` JSDoc block comment above each flagged type,
interface, schema const, or plain constant. Plain constants are `warn`-tier, so
they do not fail the gate but should be backfilled over time.

```ts
// Before (now flagged — exported type with no doc):
export type UserId = string;

// After:
/** A user's unique identifier. */
export type UserId = string;
```

### `@typescript-eslint/naming-convention` (new — error) — #32

Newly wired stock rule:

- `selector: 'typeLike'` (type aliases, interfaces, classes, enums) → `PascalCase`.
- `selector: 'enumMember'` → `PascalCase`.
- `selector: 'variable'`, destructured bindings → no format enforced (name is
  dictated by the source object/array).
- `selector: 'variable'`, everything else → `camelCase`, `PascalCase`
  (components/schemas), or `UPPER_CASE` (constants); leading underscore
  allowed.

**Fix:** Rename the offending identifier to match its selector's format.

```ts
// Before (now flagged):
type user_id = string;
enum status { active, inactive }

// After:
type UserId = string;
enum Status { Active, Inactive }
```

---

## Exempt patterns (no action required)

- Test files (`**/__tests__/**`, `**/*.test.*`, `**/*.e2e.*`): `no-inline-object-type`,
  `no-schema-outside-schema-file`, `no-type-outside-type-file`, `require-jsdoc-public`,
  and `require-jsdoc-internal` are **off** (via the `typescript` preset); `props-name-suffix`
  is **off** (via the `react` preset). `no-relative-parent-import`, `no-children-prop`,
  `hook-naming`, and `type-file-in-types-folder` remain **on** in test files.
- `.schema.ts` files are exempt from `no-schema-outside-schema-file` (that's where
  schemas belong).
- Getters, setters, object-literal shorthand methods, and function overload
  signatures: exempt from both JSDoc rules (unchanged from v3).

---

## Upgrade checklist

1. Run `eslint .` and work through the new errors:
   - Remove any `children` JSX prop; nest children between the tags instead.
   - Move `…Schema` consts into their own `*.schema.ts` files.
   - Move `*.type.ts` files under a `types/` folder.
   - Rename `*.hook.ts` files and their exported hook functions to drop the
     redundant `use` filename prefix / add the required `use` export prefix.
   - Rename exported `*.props.ts` types/interfaces to end in `Props`.
   - Add JSDoc to exported types, interfaces, and `…Schema` consts.
   - Fix `@typescript-eslint/naming-convention` offenders (type names, enum
     members).
2. Treat new `require-jsdoc-internal` (warn) findings on plain constants as a
   backlog item unless your team requires zero warnings.
