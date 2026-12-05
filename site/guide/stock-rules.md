# Enforced stock rules

Beyond the custom [`dabay6/` rules](/rules/), the presets turn on these stock rules to enforce hsp-dev-os conventions that don't need a custom rule (not the full stock set — just the convention-enforcing additions worth calling out):

| Rule | Wired in | Severity | Convention |
|------|----------|----------|------------|
| `@typescript-eslint/consistent-type-imports` | `typescript` | error | Type-only imports must use `import type` (autofixable) |
| `@typescript-eslint/naming-convention` | `typescript` | error | Type names and enum members must be PascalCase; variables must be `camelCase`, `PascalCase`, or `UPPER_CASE` (leading underscore allowed; destructured bindings are exempt) |
| `@typescript-eslint/prefer-enum-initializers` | `typescript` | error | Enum members must have explicit initializers |
| `@typescript-eslint/prefer-literal-enum-member` | `typescript` | error | Enum members must be literals (bitwise combinations of literals allowed) |

`@typescript-eslint/naming-convention` — new in v4. `selector: 'typeLike'` covers type aliases, interfaces, classes, and enums; `selector: 'enumMember'` covers enum members; both require `PascalCase`. Plain `variable` bindings allow `camelCase`, `PascalCase` (for components/schemas), or `UPPER_CASE` (for constants), with an optional leading underscore. Destructured variable bindings are exempt from format checking since their name is dictated by the source object/array.
