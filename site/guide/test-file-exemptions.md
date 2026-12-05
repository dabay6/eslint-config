# Test-file exemptions

In `**/__tests__/**`, `**/*.test.*` and `**/*.e2e.*` files (`.ts` and `.tsx`), the presets turn these `dabay6/` rules off: [`no-inferred-type-from-private-schema`](/rules/no-inferred-type-from-private-schema), [`no-inline-object-type`](/rules/no-inline-object-type), [`no-schema-outside-schema-file`](/rules/no-schema-outside-schema-file), [`no-type-outside-type-file`](/rules/no-type-outside-type-file), [`no-union-member-comment`](/rules/no-union-member-comment), [`props-name-suffix`](/rules/props-name-suffix), [`require-jsdoc-internal`](/rules/require-jsdoc-internal) and [`require-jsdoc-public`](/rules/require-jsdoc-public).

Every other `dabay6/` rule stays on in test files; each rule's page says which applies to it. The same
block also turns off the stock rules `id-length`, `unicorn/no-empty-file`, and
`react-refresh/only-export-components`.

Those globs match `.ts`/`.tsx` only, so a `.vue` test helper is **not** exempt by default — `withVue`
enforces [`no-inline-object-type`](/rules/no-inline-object-type) in every SFC. To exempt SFC test
files, add their glob to `testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honours it for
`.vue` as the `typescript` preset does for `.ts`.

The two import-shape rules, [`no-relative-parent-import`](/rules/no-relative-parent-import) and
[`prefer-relative-import`](/rules/prefer-relative-import), stay on in test files, but their
`withBase` wiring only reaches files under a `src` directory (see
[`importPaths`](/guide/import-paths)).
