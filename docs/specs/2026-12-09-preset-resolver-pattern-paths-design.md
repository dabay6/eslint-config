# Presets keep their tsconfig when its path has a pattern character

**Status:** draft.

**Work item:** `2026-12-10-preset-resolver-pattern-paths`, on the branch
`fix/preset-resolver-pattern-paths`. It answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec, not by the owner.
- **The builder:** whoever implements this spec, a person or an AI session.
- **The presets:** here, `withTypescript` (`src/typescript.ts`) and `withVue` (`src/vue.ts`), the two
  factories that write a resolver setting. Presets built on `withTypescript` inherit its setting.
- **The boundary factories:** `withArchitecture`, `withModularity` and `withWorkspace`. All three
  build their config block with `boundariesBlock` (`src/boundaries-block.ts`).
- **A consumer:** a project whose ESLint config uses this package.
- **The resolver:** the package `eslint-import-resolver-typescript` (pinned at 4.4.5), which turns an
  import's text into a file. `eslint-plugin-import-x` calls it as the ESLint setting
  `import-x/resolver` says. Its option `project` names a tsconfig, or a pattern that matches several;
  its option `tsconfig.configFile` names one tsconfig and is never read as a pattern.
- **The tsconfig:** the file the presets name, always `<tsconfigRootDir>/tsconfig.json`.
- **A misread path:** a tsconfig path for which `isMisreadAsProject` (`src/boundaries-block.ts`)
  returns `true`: it contains `*`, `?`, `(`, `[` or `{`, or, on Linux and macOS, a backslash. The
  check is deliberately broad: it also flags an unclosed `[` or `{`, which the resolver reads
  correctly. Every other path is **a plain path**.

## Intent

The presets give the resolver the tsconfig as `project`. The resolver takes a misread path for a glob
pattern. When ESLint's working directory is below the tsconfig's folder, that pattern matches nothing,
the resolver loses the tsconfig, and `import-x/no-unresolved` reports every import written through a
tsconfig `paths` alias. A folder named `app-(v2)` is enough.

ESLint runs from such a directory when someone runs it inside a package, or an editor sets its working
directory there. From the tsconfig's own folder the bug is hidden: the resolver falls back to the
`tsconfig.json` in the working directory, which is the same file.

The boundary factories got a fix for misread paths in pull request #36, which names the tsconfig under
`tsconfig.configFile`. The presets were out of its scope. The owner wants them fixed before the
package's public release (work item `2026-11-10-go-public-npm`), as a `fix:`.

## Goals, non-goals and anti-goals

**Goals:**

- With a misread path, the presets resolve aliased imports from any working directory, except where
  the folder name has a literal `*`.
- A consumer who sets `project` in their own `import-x/resolver` block gets no crash.

**Non-goals:**

- Folders with a literal `*` in their name. Aliases there fail with `project` and with `configFile`.
- The boundary factories' setting, and its documented clash with a hand-written `project`.
- A check at config build that the resolver can load the tsconfig, as the boundary factories have. A
  lost tsconfig is silent there, but in the presets it shows up as `no-unresolved` errors.
- New options.

**Anti-goals,** failures even if it technically works:

- Any change to what a consumer with a plain path gets.
- A forbidden import that boundary checks stop reporting.

## Requirements

### The presets' resolver setting

- **PRP-1** With a plain path, each preset writes `import-x/resolver` exactly as it does today: an
  object whose `typescript` entry has `project`.
- **PRP-2** With a misread path, each preset writes `import-x/resolver` as an array holding that one
  object, whose `typescript` entry has `tsconfig: { configFile: <the tsconfig> }` and no `project`.
- **PRP-3** Both forms keep the entry's other options: `alwaysTryTypes: true` in both presets, and
  `withVue`'s `extensions` list.
- **PRP-4** With a misread path, a consumer's later block that sets `import-x/resolver` replaces the
  preset's setting whole. With `project` in that block, no file reports
  `projects.map is not a function`.

The array is what makes PRP-4 work. ESLint merges two `settings` values key by key only when both are
plain objects; otherwise the later one replaces the earlier (`deepMerge` in
`node_modules/eslint/lib/config/flat-config-schema.js`). Two objects would leave `project` and
`configFile` side by side, and the resolver crashes on that pair: it skips turning `project` into a
list, then calls `.map` on it.

### Shared code

- **PRP-5** The presets and the boundary factories share one definition of a misread path and of the
  `project`-or-`configFile` choice. It lives in a module that does not import
  `eslint-plugin-boundaries`, so loading a preset does not load that plugin. The session's call.
- **PRP-6** The boundary factories write the same setting as today.

### Tests

- **PRP-7** For each preset, a test shows the setting for a plain path (PRP-1) and for a misread one
  (PRP-2, PRP-3).
- **PRP-8** A test lints with real ESLint and the real resolver, from a working directory below the
  tsconfig's folder, in a folder with a closed pair such as `(v2)` in its name. It shows that
  `withTypescript` resolves an aliased import, and it fails without the fix.
- **PRP-9** In the same setup, a test adds a consumer block with `project` and shows PRP-4: no
  `Resolve error`, and the consumer's block is the one in force.

### Documentation

- **PRP-10** `site/guide/tsconfig-root-dir.md` says which folder names are handled, that `*` is not,
  and that in those folders a consumer's own `import-x/resolver` block replaces the preset's, so it
  must name the tsconfig itself, under `tsconfig.configFile`. The session's call.

## Alternatives considered

- **The object form with `configFile`,** as the boundary factories have. Rejected: a consumer's own
  `project` then crashes the resolver on every file. The owner asked for that to be fixed.
- **Escaping the characters inside `project`.** Tried: from a subfolder the pattern still matches
  nothing.
- **Fixing the crash in the resolver.** Version 4.4.6, the newest, still has it. Rejected: the release
  would wait on someone else's project.
- **The setting `import-x/resolver-next`.** Rejected: `eslint-plugin-import-x` then ignores a
  consumer's `import-x/resolver` block without saying so.
- **Our own import plugin.** The owner raised it. Set aside: the crash is in the resolver, so the
  plugin would have to replace that too, which is far more work than the array.
- **The array form in the boundary factories too.** The owner first wanted it, then decided against
  it. Their guide tells `.vue` users to add a block that sets only `extensions`. That block would drop
  the factory's tsconfig, and boundary checks would silently pass forbidden imports.

## Risks

- **A consumer's partial resolver block loses the preset's tsconfig.** This affects only misread
  paths. A block that sets only `extensions`, or only another resolver such as `node`, merges with the
  preset's setting today and would replace it. Some setups that work today would then report
  `no-unresolved`: with only `node`, from any working directory; with only `extensions`, from a
  directory above the tsconfig's folder. The failure is loud, and PRP-10 documents the remedy.
- **A test that passes without the fix.** From the tsconfig's own folder the bug does not show, and
  the resolver remembers its fallback tsconfig for the life of the process. PRP-8 requires the test to
  be seen failing first.
- **The shared code changes the boundary factories by accident.** Their existing tests cover the
  setting they write (PRP-6).

## Left to the builder

- The shared module's name, and the shape of what it exports.
- The fixture. The existing `__tests__/fixtures/glob-(v2)` must not gain a `tsconfig.json`: its
  boundary tests rely on there being none. This repository's own `tsconfig.json` must not be what
  resolves the test's alias.
- Wording and placement of the guide text.
