# Rename the enterprise config blocks and example scope

**Status:** draft.

**Work item:** `2026-12-05-rename-enterprise-blocks`, on the branch `feat/rename-enterprise-blocks`.
It answers no issue.

**Terms used here:**

- **The owner:** the person who owns this repository and approves this spec.
- **The session's call:** a choice made by the AI session that wrote this spec. The owner saw those
  marked "confirmed" before the spec was written.
- **A block:** one object in the array an ESLint flat config is made of. Its optional `name` is a
  label, which ESLint shows in errors and in its config inspector. No rule depends on it.

## Intent

`withBase` (`src/base.ts`), the base the TypeScript presets build on, names two of its blocks
`enterprise/ignores` and `enterprise/base`. Nearly every other block this package defines is named
`dabay6/...`. The prefix looks like a leftover from the config this package was ported from, and
someone reading the config inspector can't tell whose blocks those two are. `@enterprise` is also the
example package scope in the docs.

The owner queued this on 2026-12-05 as one of the first changes after the package's public npm
release. Private names were removed from the repository for that release. `enterprise` isn't one (the
owner said so then), so this is a tidy-up and older documents may keep it.

## Goals, non-goals and anti-goals

**Goals:**

- Both blocks carry the package's own prefix.
- `enterprise` no longer appears as an example in the current docs and tests.

**Non-goals:**

- Renaming any other block, such as `eslint/recommended` or `perfectionist/recommended-natural`.
- Editing the dated documents under `docs/specs/`, `docs/plans/`, `docs/research/` and
  `docs/migrations/`, or released `CHANGELOG.md` entries. They record what was true when they were
  written (the session's call, confirmed).

**Anti-goals,** failures even if it technically works:

- A project that upgrades gets a different lint result, unless it finds one of the two blocks by its
  old name (see Risks). Asked how the upgrade should go, the owner
  said "nothing would change it would continue working as it does now".

## Requirements

### Blocks

- **BLK-1** The block `enterprise/ignores` is named `dabay6/ignores`, and `enterprise/base` is named
  `dabay6/base`. The comment in `src/base.ts` that names `enterprise/base` uses the new name.
- **BLK-2** Nothing else about the resolved config changes: no rule, option, file pattern or block
  order. The check is the diff: under `src/` it changes only the two names and comments.
- **BLK-3** The tests that find these blocks by name (`base.test.ts`, `gitignore.test.ts` and
  `import-path-rules-wiring.test.ts`, in `__tests__/`) use the new names, and check the same things
  as before.

### Docs and examples

- **DOC-1** `site/guide/config-inspector.md` and `site/guide/gitignore.md` use the new block names.
- **DOC-2** The example scope `@enterprise` becomes `@acme`, which `site/guide/import-sorting.md`
  already uses (the session's call, confirmed), in `site/guide/workspace.md` and in the JSDoc of
  `scope` in `src/types/with-workspace-options.type.ts`.
- **DOC-3** The example import group `enterprise` becomes `acme` (the session's call, confirmed), in
  `site/guide/index.md` and everywhere in `__tests__/base.test.ts`, where its pattern becomes
  `^@acme/.+`.

### Release

- **REL-1** The change ships as a minor version (the session's call, confirmed). It is committed as a
  `feat:`, from which release-please, the tool that writes this package's version and changelog from
  its commits (`release-please-config.json`), chooses a minor version.
- **REL-2** The changelog line gives both old names in full and the new prefix (the session's call),
  because it is the only notice to anyone who finds a block by its old name. release-please takes the
  line from the commit's subject, which commitlint (`commitlint.config.mjs`) limits to 72 characters
  after the type. `feat: rename enterprise/ignores and enterprise/base to the dabay6/ prefix` fits.
  The pull request's title is the same text, because release-please can list the merge commit, which
  carries that title, as a second line.

## Alternatives considered

- **Keep the old names as aliases.** A block has one name, so this would take a second block with the
  old name. A copy of `enterprise/base` would apply its rules twice, and an empty one would let a
  lookup succeed while any change made to it did nothing.
- **A major version.** Someone who finds a block by its old name could break, so strictly this is a
  breaking change. Rejected because no project of the owner's was found to do that, and a major
  version would tell everyone to expect work.
- **Keep the names.** They do no harm to linting. Rejected because the owner asked for the rename, and
  it costs least soon after the first public release, while few people can depend on the names.

## Risks

- **Someone finds a block by its old name.** A lookup such as `find(...).rules` would throw; a filter
  that removed `enterprise/ignores` would silently stop removing it. Accepted: a search of the owner's
  projects on one machine found no such lookup outside this repository, though projects that exist
  only elsewhere weren't searched. REL-2 gives notice.
- **A name is missed.** After the change, a search for `enterprise`, ignoring case, in `src/`,
  `__tests__/` and `site/` finds nothing.

## Left to the builder

- The wording of the commit subject, as long as it meets REL-1 and REL-2.
