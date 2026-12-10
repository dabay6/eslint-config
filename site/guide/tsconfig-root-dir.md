# `tsconfigRootDir` — where aliases are discovered

Directory holding the project's `tsconfig.json` / `jsconfig.json` and
`package.json`; defaults to `process.cwd()`. `withTypescript` has always used it
to resolve `parserOptions.project` and derive import-sort groups; as of v6
`withBase` accepts it too, because that is where the import aliases that
[`importPaths`](/guide/import-paths) depends on are read from. Pass `import.meta.dirname` if you
invoke ESLint from anywhere but the project root.

## Folder names with special characters

Import aliases resolve in a project whose path has `?`, `(`, `[` or `{` in it
(or, on Linux and macOS, a backslash in a folder's name) when ESLint runs from
the project's folder, or from below it with `tsconfigRootDir` set. A folder with
a literal `*` in its name is not supported: `import-x/no-unresolved` reports the
aliased imports there.

The aliases come from the `tsconfig.json` in `tsconfigRootDir`, not from one in
a package below it.
