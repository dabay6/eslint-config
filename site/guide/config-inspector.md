# Inspecting the resolved config

To see what the presets resolve to in your own project, run
[`@eslint/config-inspector`](https://github.com/eslint/config-inspector), ESLint's browser view of a
flat config, from the project's root:

```sh
npx @eslint/config-inspector
```

It lists every config block by its `name` (`enterprise/ignores`, `dabay6/import-paths`,
`dabay6/overrides` and so on), and for any file path it shows which blocks match and which rules apply,
at what severity. It is the quickest way to check why a rule is or isn't on for a file.
