# `tsconfigRootDir` — where aliases are discovered

Directory holding the project's `tsconfig.json` / `jsconfig.json` and
`package.json`; defaults to `process.cwd()`. `withTypescript` has always used it
to resolve `parserOptions.project` and derive import-sort groups; as of v6
`withBase` accepts it too, because that is where the import aliases that
[`importPaths`](/guide/import-paths) depends on are read from. Pass `import.meta.dirname` if you
invoke ESLint from anywhere but the project root.
