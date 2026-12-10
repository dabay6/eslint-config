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
  `import-x/resolver` says. Its option `project` names a tsconfig, or a glob pattern that matches
  several; its option `tsconfig.configFile` names one tsconfig and is never read as a pattern.
- **The tsconfig:** the file the presets name, always `<tsconfigRootDir>/tsconfig.json`.
  `tsconfigRootDir` is the presets' option for the project's folder. It defaults to the working
  directory, and `withTypescript` throws when there is no tsconfig there. So linting from below the
  tsconfig's folder works only for a consumer who sets it, usually to `import.meta.dirname`.
- **The working directory:** what `process.cwd()` returns. ESLint's own `cwd` option is the same unless
  a tool sets it. The resolver expands a pattern against ESLint's, and reads a relative path against
  `process.cwd()`. When a tool starts ESLint's below the tsconfig's folder and the process above it,
  the bug stays.
- **A misread path:** a path for which `isMisreadAsProject` (`src/boundaries-block.ts`) returns
  `true`: it contains `*`, `?`, `(`, `[` or `{`, or, on Linux and macOS, a backslash. Every other path
  is **a plain path**. Not every misread path really is misread: the resolver reads `[` and `{` as a
  pattern only when the closing `]` or `}` follows.

## Intent

The presets give the resolver the tsconfig as `project`, an absolute path when `tsconfigRootDir` is
one. The resolver takes a misread path for a glob pattern. When the working directory is below the
tsconfig's folder, that pattern matches nothing, the resolver loses the tsconfig, and
`import-x/no-unresolved` reports every import written through a tsconfig `paths` alias. A project
folder named `app-(v2)` is enough.

The working directory is below that folder when someone runs ESLint inside a package, or an editor
starts it there, in a project that sets `tsconfigRootDir`. From the
tsconfig's own folder the bug is hidden: the resolver falls back to the `tsconfig.json` in the working
directory, which is the same file.

The boundary factories got a fix for misread paths in pull request #36, which names the tsconfig under
`tsconfig.configFile`. The presets were out of its scope. The owner wants them fixed before the
package's public release (work item `2026-11-10-go-public-npm`), as a `fix:`.

The fix here is to give `project` as a path relative to the working directory. From
`app-(v2)/packages/web` that is `../../tsconfig.json`. The folder's name is gone from the path, so
nothing is left to misread. The resolver reads a relative `project` against the working directory, so
it finds the same file.

## Goals, non-goals and anti-goals

**Goals:**

- With a misread path, the presets resolve aliased imports when the working directory is the
  tsconfig's folder or below it, unless a folder's name has a literal `*`.

**Non-goals:**

- Folders with a literal `*` in their name. In tests, aliases there failed from every working
  directory, even with the tsconfig under `configFile`, so the cause is not how the tsconfig is named. PRP-2 treats `*` like the other characters, which
  makes no difference there.
- Working directories from which the relative path is misread too, where the setting stays as it is
  today. From above the tsconfig's folder that mostly works today. Two cases fail today and still
  will: a folder beside the tsconfig's, when the tsconfig's own folder has the character; and a folder
  above it that is itself inside another folder with one.
- The boundary factories' setting.
- The resolver's crash, `projects.map is not a function`, when a consumer sets `configFile` in their
  own resolver block and it merges with the preset's `project`. It happens today with any path. This
  work neither causes it nor makes it more common.
- A check at config build that the resolver can load the tsconfig, as the boundary factories have. A
  lost tsconfig is silent there, but in the presets it shows up as `no-unresolved` errors.
- New options.

**Anti-goals,** failures even if it technically works:

- Any change to what a consumer with a plain path gets.
- A consumer's own `import-x/resolver` block that works today and stops working.

## Requirements

### The presets' resolver setting

- **PRP-1** With a plain path, each preset writes `import-x/resolver` exactly as it does today.
- **PRP-2** With a misread path, each preset works out the tsconfig's path relative to the working
  directory at the time the preset is called. When that relative path is plain, the preset writes it
  as `project`. When it is misread too, the preset writes `project` as it does today.
- **PRP-3** Nothing else in the setting changes: it stays an object, `alwaysTryTypes` and `withVue`'s
  `extensions` stay, and no `tsconfig.configFile` is written. A consumer's own block therefore merges
  with it as today.
- **PRP-4** Both presets get this choice from one shared function, which uses the boundary factories'
  own `isMisreadAsProject`. The session's call.

### Tests

- **PRP-5** For each preset, a test shows the `project` it writes for a plain path, for a misread path
  from below the tsconfig's folder, and for a misread path whose relative path is misread too. Each
  compares the whole `import-x/resolver` value, so it covers PRP-3.
- **PRP-6** A test lints with real ESLint and the real resolver, from a working directory below the
  tsconfig's folder, in a project folder named with brackets that open and close, such as
  `app-(v2)`. It shows that `withTypescript`, given `tsconfigRootDir`, resolves an aliased import, and
  it fails without the fix. Mocking `process.cwd()` is enough, with ESLint's own `cwd` option set to
  the same folder, as long as the test is seen to fail without the fix and pass with it.

### Documentation

- **PRP-7** `site/guide/tsconfig-root-dir.md` says that aliases resolve in a project whose folder name
  has `?`, `(`, `[`, `{` or a backslash when ESLint runs from that folder, or from below it with
  `tsconfigRootDir` set, and that `*` is not supported. It also says that the aliases come from that
  folder's `tsconfig.json`, not from one in a package below it. The session's call.

## Alternatives considered

What was "tried" or "tested" here and above ran real ESLint 10 or the resolver alone (4.4.5) on
throwaway projects, since deleted. The results are in the work item's brainstorm record,
which is kept outside this repository: `yak work brainstorm-show` prints it.

- **`tsconfig.configFile`, in an object,** as the boundary factories have. Rejected: ESLint merges it
  with a consumer's own `project`, and the resolver crashes on every file when it gets both.
- **`tsconfig.configFile`, in an array,** which ESLint doesn't merge. The owner first chose this. It
  was dropped when a test showed that a consumer's block naming only `extensions` or another resolver
  would replace the preset's setting, and lose aliases that resolve today.
- **Escaping the characters inside `project`.** Tried: from below, the pattern still matches nothing.
- **Fixing the crash in the resolver.** Version 4.4.6, the newest, still has it. Rejected: the release
  would wait on someone else's project.
- **The setting `import-x/resolver-next`.** Rejected: `eslint-plugin-import-x` then ignores a
  consumer's `import-x/resolver` block without saying so.
- **Our own import plugin.** The owner raised it. Set aside: the crash is in the resolver, so the
  plugin would have to replace that too, which is far more work.

## Risks

- **A process that changes its working directory after loading the config.** ESLint imports an
  unchanged config once per process, so in a long-lived process, such as an editor's, the relative path
  stays the one worked out first. From another directory it names another file. If nothing is there,
  the resolver falls back to the new directory's own tsconfig, so aliases that resolve today from a
  folder above the project are lost. If another project's tsconfig is there, the resolver uses
  that one, even when linting from the tsconfig's own folder, which works today. Accepted, as the
  session's call: it needs a misread path, a changed directory, and a tsconfig at just that place,
  usually above the project. Not tested, and whether common editors change directory was not checked.
- **A package with its own `tsconfig.json`.** In a project with a misread path, someone linting from
  inside such a package gets the package's tsconfig today, through the resolver's fallback. After the
  fix they get the one `tsconfigRootDir` names, as projects with a plain path already do. An alias
  that only the package's tsconfig defines would then be reported. Accepted, as the session's call:
  the fallback was never meant, and the consumer named the other tsconfig.
- **A test that passes without the fix.** From the tsconfig's own folder the bug does not show, and
  the resolver remembers its fallback tsconfig for the life of the process. PRP-6 requires the test to
  be seen failing first, and it goes in a test file of its own, since Vitest isolates each file.

## Left to the builder

- Where the shared function lives, and its name.
- The fixture. The existing `__tests__/fixtures/glob-(v2)` must not gain a `tsconfig.json`: its
  boundary tests rely on there being none. This repository's own `tsconfig.json` must not be what
  resolves the test's alias.
- Wording and placement of the guide text.
