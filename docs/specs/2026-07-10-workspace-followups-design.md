# `withWorkspace` follow-ups — configurable resolver tsconfig + wider companion globs — design

- **Status:** Implemented (PR #51)
- **Issue:** #37 follow-ups (noted in PR #49; not blocking the v4.2.0 ship)
- **Date:** 2026-07-10
- **Repo:** `@dabay6/eslint-config`

## Summary

Two small, additive refinements to the `withWorkspace` factory shipped in v4.2.0,
surfaced as non-blocking follow-ups in the #37 final review / PR:

1. **Configurable resolver tsconfig** — `withWorkspace` hardcoded the boundaries
   resolver's tsconfig to `<rootDir>/tsconfig.json`. A consumer whose tsconfig
   lives elsewhere (or who uses a dedicated resolution/paths tsconfig) couldn't
   point the resolver at it, so cross-package classification silently no-ops.
   Add an optional `tsconfigPath` — relative paths resolve under `rootDir`,
   absolute paths are used as-is, default unchanged.
2. **Wider companion-block file coverage** — the opt-in `dabay6/workspace-imports`
   deep-import rule only globbed TypeScript files (formerly `TS_FILES`), so deep
   imports from `.js/.jsx/.cjs/.mjs` files escaped it. The boundaries graph block
   itself is unrestricted; widen the companion (shipped as `IMPORT_RULE_FILES`)
   to cover all JS+TS so the two blocks govern the same file universe.

Ships as **v4.2.x → v4.3.0 (minor, additive)** — no change to existing behavior
(both are new capability / a strictly-wider default that only adds coverage).

## Non-goals

- A `publicApiImportFiles?` override option for the companion block — YAGNI; the
  widened default covers the real gap. Revisit only if a consumer needs to scope
  the rule to a file subset.
- Changing the boundaries graph block's (unrestricted) file coverage.

## Changes

### 1. `tsconfigPath` option (configurable resolver tsconfig)

`src/types/with-workspace-options.type.ts` — add:
```ts
  /**
   * Path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to
   * their source, for boundaries classification. A relative path resolves under
   * `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`.
   */
  tsconfigPath?: string;
```

`src/workspace.ts` — replace the hardcoded `resolverProject` with the resolved
override (default unchanged):
```ts
export const withWorkspace = ({ …, rootDir, scope, tsconfigPath }: WithWorkspaceOptions) => {
  …
  const resolverProject =
    tsconfigPath == null
      ? path.join(rootDir, 'tsconfig.json')
      : path.isAbsolute(tsconfigPath)
        ? tsconfigPath
        : path.join(rootDir, tsconfigPath);

  const blocks = boundariesBlock({ elements, ignore, name: 'dabay6/workspace', resolverProject, rootDir, rules });
  …
};
```
Behavior when `tsconfigPath` is omitted is byte-identical to today.

### 2. Widen the companion-block globs to JS+TS

`src/workspace.ts` — change the `TS_FILES` constant (used only by
`publicApiImportsBlock`'s `files`) to cover JS as well as TS, and rename it to
reflect the broadened scope:
```ts
/** File extensions the workspace-imports companion block applies `no-restricted-imports` to. */
const IMPORT_RULE_FILES = [
  '**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts',
  '**/*.js', '**/*.jsx', '**/*.cjs', '**/*.mjs',
];
```
(Update the single reference in `publicApiImportsBlock`.) The deep-import rule now
fires on JS files too — a strictly wider default that only adds coverage, never
removes it.

## Testing

- **Unit (`__tests__/workspace.test.ts`):**
  - `tsconfigPath` omitted → block's `import/resolver.typescript.project` ===
    `<rootDir>/tsconfig.json` (existing assertion still holds).
  - relative `tsconfigPath` (e.g. `'tsconfig.eslint.json'`) → resolves to
    `<rootDir>/tsconfig.eslint.json`.
  - absolute `tsconfigPath` → used verbatim.
  - `dabay6/workspace-imports` block's `files` includes both a `.ts` and a `.js`
    glob (e.g. `**/*.ts` and `**/*.js`).
- Existing behavior tests (`__tests__/workspace-behavior.test.ts`) remain green
  (the widened globs are a superset; the fixture is TS).
- Full gate green: `npm run typecheck && npm run test && npm run build && npm run lint`.

## Discoverability & docs

- JSDoc on the new `tsconfigPath` option (above).
- README `withWorkspace` subsection: document `tsconfigPath` (with the
  relative/absolute + default note), and update the resolver-precondition callout
  to mention it as the escape hatch when the resolving tsconfig isn't
  `<rootDir>/tsconfig.json`. Note the deep-import rule now covers JS+TS.
- `docs/migrations/2026-07-10-v4.3-workspace-followups.md` (match existing note
  format): additive; the new `tsconfigPath` option and the wider deep-import
  coverage. Reference #37.

## Release

**v4.3.0**, `feat(config):` commits (additive, non-breaking). release-please cuts
the minor (squash-only repo → squash subject keeps a `feat:` prefix, else
`Release-As: 4.3.0`).

## Open items

- Confirm `path.isAbsolute` handles the Windows-drive + POSIX cases the consumers
  use (it does, per Node's platform-aware `path`); relative paths join under
  `rootDir` with `path.join` (matches the existing default's construction).
