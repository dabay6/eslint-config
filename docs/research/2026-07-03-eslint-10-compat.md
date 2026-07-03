# ESLint 10 Dependency Compatibility Matrix

**Date:** 2026-07-03
**Author:** Investigation gate — Task 1

---

## ESLint 10 Target

```
npm view eslint@latest version engines
→ version = '10.6.0'
→ engines = { node: '^20.19.0 || ^22.13.0 || >=24' }

npm view eslint dist-tags --json
→ { "latest": "10.6.0", "maintenance": "9.39.4" }
```

**eslint devDep target:** `10.6.0`

---

## Raw `npm view` Output

```
=== @eslint/js ===
@eslint/js@latest (10.0.1): peerDependencies.eslint = '^10.0.0'
@eslint/js@9.39.4 (current): no eslint peer dep (it IS part of the eslint package; version is locked 1:1 to eslint)

=== typescript-eslint ===
version = '8.62.1'
peerDependencies.eslint = '^8.57.0 || ^9.0.0 || ^10.0.0'

=== @typescript-eslint/parser ===
version = '8.62.1'
peerDependencies.eslint = '^8.57.0 || ^9.0.0 || ^10.0.0'

=== @typescript-eslint/utils ===
version = '8.62.1'
peerDependencies.eslint = '^8.57.0 || ^9.0.0 || ^10.0.0'

=== eslint-plugin-perfectionist ===
version = '5.9.1'
peerDependencies.eslint = '^8.45.0 || ^9.0.0 || ^10.0.0'

=== eslint-plugin-unicorn ===
version = '70.0.0'
peerDependencies.eslint = '>=10.4'
  — 70.0.0 admits eslint 10 ONLY (>=10.4, no 9.x)
  — 69.0.0: >=10.4   68.0.0: >=10.4   67.0.0: >=10.4   66.0.0: >=10.4
  — 65.0.1: >=9.38.0 (admits BOTH 9 and 10)
  — 65.0.0: >=9.38.0   64.0.0: >=9.38.0   63.0.0: >=9.38.0   62.0.0: >=9.38.0

=== @stylistic/eslint-plugin ===
version = '5.10.0'
peerDependencies.eslint = '^9.0.0 || ^10.0.0'

=== eslint-plugin-import ===
version = '2.32.0'
peerDependencies.eslint = '^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9'
  — 2.32.0: up to ^9 ONLY — NO eslint 10 support
  — 2.31.0: ^2 || ... || ^9 (same)
  — 2.30.0: ^2 || ... || ^8 (older, same problem)
  — No version of eslint-plugin-import admits eslint 10.
  — Note: eslint-plugin-import-x@4.17.1 (the maintained fork) admits '^8.57.0 || ^9.0.0 || ^10.0.0'

=== eslint-import-resolver-typescript ===
version = '4.4.5'
peerDependencies.eslint = '*'

=== eslint-plugin-react-refresh ===
version = '0.5.3'
peerDependencies.eslint = '^9 || ^10'

=== eslint-plugin-jest-dom ===
version = '5.5.0'
peerDependencies.eslint = '^6.8.0 || ^7.0.0 || ^8.0.0 || ^9.0.0'
  — 5.5.0: up to ^9 ONLY — NO eslint 10 support
  — 5.4.0: same   5.3.0: same
  — Latest is 5.5.0; no version of eslint-plugin-jest-dom admits eslint 10.

=== eslint-plugin-testing-library ===
version = '7.16.2'
peerDependencies.eslint = '^8.57.0 || ^9.0.0 || ^10.0.0'

=== eslint-plugin-tailwindcss ===
version = '4.0.6'
peerDependencies.eslint = '^9.0.0 || ^10.0.0'

=== globals ===
version = '17.7.0'
peerDependencies.eslint = (none — no eslint peer dep)
```

---

## Compatibility Table

| Package | Current version | Latest version | Chosen version | ESLint peer range | Admits eslint 9? | Admits eslint 10? |
|---|---|---|---|---|---|---|
| `@eslint/js` | 9.39.4 | 10.0.1 | **10.0.1** | `^10.0.0` | No | Yes |
| `typescript-eslint` | 8.59.4 | 8.62.1 | **8.62.1** | `^8.57.0 \|\| ^9.0.0 \|\| ^10.0.0` | Yes | Yes |
| `@typescript-eslint/parser` | 8.59.4 | 8.62.1 | **8.62.1** | `^8.57.0 \|\| ^9.0.0 \|\| ^10.0.0` | Yes | Yes |
| `@typescript-eslint/utils` | 8.59.4 | 8.62.1 | **8.62.1** | `^8.57.0 \|\| ^9.0.0 \|\| ^10.0.0` | Yes | Yes |
| `eslint-plugin-perfectionist` | 5.9.0 | 5.9.1 | **5.9.1** | `^8.45.0 \|\| ^9.0.0 \|\| ^10.0.0` | Yes | Yes |
| `eslint-plugin-unicorn` | 64.0.0 | 70.0.0 | **70.0.0** | `>=10.4` | No | Yes (10.4+ only) |
| `@stylistic/eslint-plugin` | 5.10.0 | 5.10.0 | **5.10.0** | `^9.0.0 \|\| ^10.0.0` | Yes | Yes |
| `eslint-plugin-import` | 2.32.0 | 2.32.0 | **blocked** | `^2 \|\| ... \|\| ^9` | Yes | **No** |
| `eslint-import-resolver-typescript` | 4.4.4 | 4.4.5 | **4.4.5** | `*` | Yes | Yes |
| `eslint-plugin-react-refresh` | 0.5.2 | 0.5.3 | **0.5.3** | `^9 \|\| ^10` | Yes | Yes |
| `eslint-plugin-jest-dom` | 5.5.0 | 5.5.0 | **blocked** | `^6.8.0 \|\| ... \|\| ^9.0.0` | Yes | **No** |
| `eslint-plugin-testing-library` | 7.16.2 | 7.16.2 | **7.16.2** | `^8.57.0 \|\| ^9.0.0 \|\| ^10.0.0` | Yes | Yes |
| `eslint-plugin-tailwindcss` | 3.18.3 | 4.0.6 | **3.18.3 (keep)** | 3.18.3 declares no `eslint` peer | Yes | Yes |
| `globals` | 17.6.0 | 17.7.0 | **17.7.0** | (none) | Yes | Yes |

---

## Decision

### PATH = **hard-move** (to ESLint 10, major bump)

A `widen` path requires **every** dependency to have at least one version admitting both eslint 9 and eslint 10 simultaneously. Two packages have **no** release that admits eslint 10:

1. **`eslint-plugin-import@2.32.0`** — peer range `^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9`. No version of the `eslint-plugin-import` npm package has ever published support for eslint 10. The actively maintained fork `eslint-plugin-import-x` supports it (`^8.57.0 || ^9.0.0 || ^10.0.0`), but that is a different package requiring a migration.

2. **`eslint-plugin-jest-dom@5.5.0`** — peer range `^6.8.0 || ^7.0.0 || ^8.0.0 || ^9.0.0`. The latest published version (5.5.0) does not support eslint 10 and there is no version that does.

Additionally, `eslint-plugin-unicorn@66+` dropped eslint 9 support (`>=10.4`), and `@eslint/js@10.x` only supports eslint 10. These two compound the hard-move requirement but are secondary to the blocking packages above.

### Recorded PATH: `hard-move`

| Decision field | Value |
|---|---|
| PATH | `hard-move` |
| eslint devDep target | `10.6.0` |
| `engines.node` change required? | **No** — current `>=22.18.0` satisfies `^22.13.0` in eslint 10's engine requirement |
| Primary blocker | `eslint-plugin-import@2.32.0` (no eslint 10 release; must migrate to `eslint-plugin-import-x`) |
| Secondary blocker | `eslint-plugin-jest-dom@5.5.0` (no eslint 10 release; upstreaming required or removal/replacement) |

### Per-dependency target versions (for Tasks 2–5)

| Package | Target version | Notes |
|---|---|---|
| `eslint` (devDep + peer) | `10.6.0` | Hard-pin or `^10.6.0` |
| `@eslint/js` | `10.0.1` | Must match eslint major |
| `typescript-eslint` | `8.62.1` | |
| `@typescript-eslint/parser` | `8.62.1` | |
| `@typescript-eslint/utils` | `8.62.1` | |
| `eslint-plugin-perfectionist` | `5.9.1` | |
| `eslint-plugin-unicorn` | `70.0.0` | Requires eslint `>=10.4`; target eslint 10.6.0 satisfies this |
| `@stylistic/eslint-plugin` | `5.10.0` | Already up to date |
| `eslint-plugin-import` | **REPLACE** with `eslint-plugin-import-x@4.17.1` | Original package has no eslint 10 support |
| `eslint-import-resolver-typescript` | `4.4.5` | |
| `eslint-plugin-react-refresh` | `0.5.3` | |
| `eslint-plugin-jest-dom` | **BLOCKED** — `5.5.0` top; no eslint 10 support | Needs upstream fix, removal, or replacement |
| `eslint-plugin-testing-library` | `7.16.2` | Already up to date |
| `eslint-plugin-tailwindcss` | **`3.18.3` (keep)** | 3.18.3 declares no `eslint` peer (fine on eslint 10) and supports `tailwindcss ^3.4 \|\| ^4`; keeping it avoids forcing `tailwindcss ^4` on consumers, which bumping to 4.0.6 would require. |
| `globals` | `17.7.0` | |
