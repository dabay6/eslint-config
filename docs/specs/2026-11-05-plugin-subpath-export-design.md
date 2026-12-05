# Share one dabay6 plugin object and add a /plugin subpath export

**Status:** draft.

**Work item:** `2026-11-05-rename-lint-configs`. No GitHub issue. The item's id and stored title
still say "rename", because yak (the owner's work-item tracker) cannot retitle an item. The
brainstorm (the design conversation with the owner, recorded on the work item, `yak work brainstorm
show`) rescoped it to this spec's title, and nothing gets renamed. "The session" below means the AI
session that ran that brainstorm and wrote this spec: a choice marked "the session's call" was made
by it, not by the owner.

## Intent

`@dabay6/eslint-config` started as a package of importable ESLint flat configs. It now also ships 22
custom rules, built into it as the `dabay6` plugin (`src/plugin.ts`). The owner first wanted to rename
the package, or split the rules out into a separate `@dabay6/eslint-plugin`, because the name
describes only half of what the package contains. The brainstorm turned down both:

- A new name gave the owner little. `@antfu/eslint-config` ships its own plugins and still keeps the
  `eslint-config` name, which is also what people search for.
- A second package brings version mismatch between the two packages, publish ordering, a GitHub
  Packages access grant in every consumer's CI, and a dogfooding cycle (this repo lints itself with
  its own `dist`, and a separate plugin package would need the config to lint itself). The owner
  called the cycle the deal breaker.

Two things are still worth doing, now that both packages may go public:

1. **A latent "Cannot redefine plugin" clash.** ESLint's flat config rejects two *different* objects
   registered under the same plugin name. Today the presets register the original `dabay6Plugin`
   (`src/base.ts:133`, `src/typescript.ts:175`, `src/jsx-rules.ts:26`, `src/react.ts:74`,
   `src/vue.ts:114`). The default export is a *copy*, `{ ...dabay6Plugin, configs }`
   (`src/index.ts:106`). So a consumer who spreads a preset and also registers the default export as
   `dabay6`, which is the pattern ESLint documents for a plugin, gets a config-load error. The owner
   does not want a future public user breaking their setup this way.
2. **No clean way in for someone who wants only the rules.** Such a user today has to import the
   whole config package's default export, presets and all. A `@dabay6/eslint-config/plugin` subpath
   gives them a plugin-only import, without a second package.

The owner accepts that the rules keep living inside `@dabay6/eslint-config`.

## Goals, non-goals and anti-goals

**Goals:**

- Every way one installed copy of the package hands out the `dabay6` plugin hands out the same
  object, so the clash above cannot come from mixing its exports. Two different installed copies of
  the package in one process (for example, two versions in a monorepo) are still two objects and
  still clash; that is outside this work.
- `import dabay6 from '@dabay6/eslint-config/plugin'` gives the plugin with its rules, and works
  alongside the presets.
- The current consumers, the owner's other projects, lint exactly as they do today after a version bump,
  with no changes to their configs. They are the owner's own repositories, outside this one, and a
  builder here cannot run them. The guarantee rests on the rules and presets staying the same objects
  with the same contents, checked by PLUG-2 and the existing tests. The owner confirms it when they
  bump each consumer after release.

**Non-goals:**

- Renaming `@dabay6/eslint-config` or `@dabay6/biome-config`. The owner decided against it.
- A separate `@dabay6/eslint-plugin` package. Rejected; see Alternatives.
- Borrowing ideas from `antfu/eslint-config` or `antfu/eslint-plugin-antfu`. The owner: "that's for
  another day".
- Branding, which is its own work item (`2026-11-05-brand-assets`).
- Publishing to npmjs.com. The package stays on GitHub Packages.
- Per-rule documentation pages or `meta.docs.url` on the rules.

**Anti-goals,** failures even if it technically works:

- Any rule, severity, option or preset content changes for an existing consumer.
- The repo can no longer lint itself the way it does now: `eslint.config.mjs` imports
  `./dist/index.js` and spreads `dabay6.configs.typescript`.
- A breaking change to the root export: removing `rules` or `configs` from the default export, or
  changing the `dabay6/` rule prefix.

## Requirements

### Plugin identity

- **PLUG-1** The default export of `@dabay6/eslint-config` is the same object (`===`) as the plugin
  the presets register under `plugins.dabay6`.
- **PLUG-1a** That one object is `dabay6Plugin`, defined in `src/plugin.ts`. The root entry
  (`src/index.ts`) attaches the `configs` object to it when it loads, and exports it as the default.
  No copy of the plugin is made anywhere (no spread, no `Object.assign` into a new object). The
  session's call: it is the pattern ESLint documents for a plugin that ships configs.
- **PLUG-1b** `configs` is attached as a non-enumerable property (`Object.defineProperty`, with the
  `configs` object itself as its value, `enumerable: false`, `writable: true`,
  `configurable: true`), so `Object.keys`, spreads, `JSON.stringify` and deep walkers that follow
  enumerable keys never reach the preset getters. Reading `dabay6.configs.<name>`, and ESLint's own
  lookup of `plugin.configs`, work as before. The owner's decision (2026-11-05), knowing it changes
  the root export's enumerable keys (see PLUG-2 and Risks).
- **PLUG-2** The default export keeps its current shape: `rules` holds all 22 custom rules, and
  `configs` holds every current preset (`base`, `biomeCompat`, `disableUnsafe`, `html`, `ink`,
  `preact`, `react`, `relaxTests`, `tailwind`, `typescript`, `zod`) as getters that build a fresh
  config on each access, as they do now. One difference, from PLUG-1b: `configs` is no longer an
  enumerable key, so `Object.keys(dabay6)` and `{ ...dabay6 }` show `meta` and `rules` but not
  `configs`. Reading `dabay6.configs` is unchanged.
- **PLUG-3** The `Dabay6Plugin` type of the default export stays as precise as it is now: each
  `configs` member keeps its type and JSDoc in a consumer's editor.
- **PLUG-4** A flat config that spreads `dabay6.configs.typescript` and also has a block with
  `plugins: { dabay6 }` (the default export) loads and lints without error.

### The /plugin subpath

- **SUB-1** The package exports a `./plugin` subpath with `types` and `default` conditions, built to
  `dist/`. Its default export is the `dabay6` plugin, `dabay6Plugin` from `src/plugin.ts`. This
  touches `package.json` (`exports`), `tsup.config.ts` (a second `entry`) and `tsconfig.dist.json`
  (its `files`, for BLD-2), besides the source. BLD-3 also changes `.github/workflows/ci.yml`, and
  DOC-1 and DOC-2 change `README.md`. The `/plugin` types resolve under the `exports`-aware module
  resolutions (`node16`, `nodenext`, `bundler`). `node10` ignores `exports` and is not supported for
  `/plugin`; the root entry keeps its top-level `main` and `types` as now.
- **SUB-2** The `/plugin` default export is the same object (`===`) as the root default export when
  both are imported in one process, so mixing `/plugin` with any preset or with the root export cannot
  clash.
- **SUB-3** `dabay6Plugin` in `src/plugin.ts` is declared with a type that is `ESLint.Plugin` with
  `rules` required (not optional as in `ESLint.Plugin`), so a `/plugin` consumer can read
  `plugin.rules` without a non-null assertion. That type does not declare `configs`, because
  importing only `/plugin` does not load the presets, so `configs` is absent at runtime then (see
  Risks). The root default export keeps the existing `Dabay6Plugin` type
  (`src/types/dabay6-plugin.type.ts`), per PLUG-3.
- **SUB-4** A flat config that registers only the `/plugin` export as `dabay6` and turns on one
  `dabay6/` rule lints with that rule.

### Build and checks

- **BLD-1** The build produces `dist/index.js`, `dist/index.d.ts`, `dist/plugin.js` and
  `dist/plugin.d.ts`, with the plugin object defined once in a module the two entries share, not
  copied into each entry.
- **BLD-2** `typecheck:dist` checks `dist/plugin.d.ts` as well as `dist/index.d.ts`.
- **BLD-2a** `typecheck:dist` also compiles a small type-check file that imports both entries by
  package name and fails to compile if the types drift. It asserts that `dabay6.configs.typescript`
  (and one other preset) has its precise factory return type, not `any` or an index-signature
  type, which guards PLUG-3. It also asserts that `/plugin`'s `rules` is required and that
  `/plugin`'s type has no `configs`, which guards SUB-3.
- **BLD-3** A check that runs in CI against the built `dist` proves PLUG-1 and SUB-2. The source-level
  tests cannot prove them, since the risk is in how the build splits modules. It imports both entries
  by package self-reference (`@dabay6/eslint-config` and `@dabay6/eslint-config/plugin`), not by
  `dist/` file paths, so it also proves the `exports` map resolves. In a separate process that imports
  only `/plugin`, it also asserts that `configs` is absent, which proves `/plugin` alone does not load
  the root entry or the presets. It runs in the CI
  `build` job after `npm run build`, beside `typecheck:dist`, and fails (never skips) when `dist` is
  missing. It is not a file matched by vitest's `__tests__/**/*.test.ts` include, because the CI
  `test` job never builds `dist` and would fail on it.
- **BLD-4** Source-level tests cover PLUG-1 in source (catching a regression to a copy before the
  build), PLUG-2, PLUG-4 and SUB-4. BLD-3 is what proves PLUG-1 and SUB-2 in the built package. The existing `__tests__/index.test.ts`
  tests keep passing unchanged.
- **BLD-5** `eslint.config.mjs` is unchanged, and `npm run lint` passes on the repo.

### Docs and release

- **DOC-1** The README's Exports section gains a row for `@dabay6/eslint-config/plugin`, and a short
  "Using the rules without the presets" example that registers it as `dabay6` and turns on a rule.
- **DOC-2** The README's description of the default export says that it is the same plugin object the
  presets register, so registering it again next to a preset is safe.
- **DOC-3** The change ships as a `feat:` commit (a minor version under release-please), not a
  breaking one. The commit body notes that `configs` is no longer an enumerable key of the default
  export (PLUG-2).

## Alternatives considered

- **Rename the package.** Rejected by the owner: a new name gave little, and the `eslint-config` name
  is what people search for. `@antfu/eslint-config` ships plugins under that name too.
- **A separate `@dabay6/eslint-plugin` package**, in this repo as a workspace or in its own repo.
  Rejected by the owner. It brings version mismatch (a public user installing it at another version
  than the config), publish ordering, a GitHub Packages access grant for consumers' CI, and a
  dogfooding cycle, the deal breaker. A separate repo would also duplicate the `@/` alias, the bundled
  `@typescript-eslint/utils` and the 24 rule test files.
- **Leave everything as is.** Rejected: the redefine clash is real today, and gets more likely once
  strangers use the package and follow ESLint's documented pattern.
- **Fix identity only, no subpath.** Weighed: once PLUG-1 holds, a rules-only user could register
  the root default export. Rejected because the owner asked for a plugin-only door, and `/plugin`
  states that intent in the import path. It also leaves room to split later without breaking anyone
  who uses it.
- **Make the presets register the copy instead of the original.** Rejected: the copy carries
  `configs`, which `index.ts` builds from the preset factories. Having those factories import it back
  creates an import cycle between `index.ts` and every preset module.
- **Make `/plugin` re-export the root default export,** so it always carries `configs`. Rejected,
  the session's call: importing `/plugin` would then load every preset's third-party plugins (vue,
  react, tailwind, zod and the rest), which a rules-only user doesn't want, and the import path would
  promise less than it delivers.

## Risks

- **The build copies the plugin into both entries,** which would break SUB-2 in the published package
  while every source test passes. Handled by BLD-1 (one shared module) and BLD-3 (a check on the
  built `dist`). tsup splits shared code into a chunk for ESM builds with more than one entry. The
  builder confirms that in the output, not by assumption.
- **The plugin object's shape depends on what was imported.** With the session's chosen mechanism
  (`configs` attached to the shared `dabay6Plugin` when the root entry loads), `/plugin` alone has no
  `configs`, and `/plugin` imported next to the root has them. Handled by SUB-3: the `/plugin` type
  doesn't promise `configs`, and the README documents `/plugin` as rules-only.
- **Attaching `configs` evaluates the preset getters too early.** `Object.assign` or a spread copies
  getter *values*, which would build every preset at import time and freeze one array per preset,
  breaking PLUG-2's fresh-array behavior (tested by `configs.biomeCompat returns a fresh array on each
  access`). Handled by PLUG-1b: `Object.defineProperty` with the `configs` object itself as the
  value, never by spreading `configs` or copying its members.
- **ESLint 10 reads `plugin.configs`.** Once the presets' plugin carries `configs`, a config's
  `extends: ['dabay6/typescript']` resolves through the getter. That is a new way in, not a break, and
  it is not promised or documented by this work.
- **Consumers see a change.** The rules and presets are the same objects with the same contents. The
  presets' `plugins.dabay6` object now carries `configs`, but as a non-enumerable property
  (PLUG-1b), so enumerating its keys shows the same `meta` and `rules` as today. The root default
  export, though, loses `configs` as an *enumerable* key: code that spreads it (`{ ...dabay6 }`) or
  lists its keys no longer gets `configs`, while `dabay6.configs.<name>` works as before. A spread
  copy still type-checks as having `configs` but lacks it at runtime. Copying the plugin is already
  the mistake that causes the redefine clash, so this only bites code that was already wrong. The
  alternative, keeping `configs` enumerable, keeps the root's shape exactly, at the cost of the
  endless-walk risk below. The owner chose non-enumerable, accepting this change. Whether
  the owner's other projects read `plugins.dabay6.configs` directly is an assumption, not checked from
  this repo: the session expects not, since nothing documented them doing so. The minor-version bump
  (DOC-3) carries any residue.
- **The shared plugin refers to itself through getters.** Each preset block holds the plugin, whose
  `configs` getters build fresh preset blocks that hold the plugin again. A deep walker that detects
  cycles by object identity would never see a repeat, since each getter read builds new arrays, and
  would recurse without end. Handled by PLUG-1b: walkers that follow enumerable keys (spread,
  `Object.keys`, `JSON.stringify`, `structuredClone`, most deep-equal helpers) never reach `configs`.
  ESLint itself serializes plugins by name in `--print-config` and in its cache key. The PLUG-4 and
  SUB-4 tests load real flat configs, so they catch a walk inside ESLint.

## Left to the builder

- Whether the `/plugin` entry is `src/plugin.ts` itself (gaining a default export) or a thin new entry
  file that re-exports it. Either satisfies SUB-1.
- How the `Dabay6Plugin` type is applied to the default export without a cast, as long as PLUG-3
  holds.
- Whether to add `meta.version` to the plugin's `meta` (today only `meta.name`). Nothing here
  requires it.
- How BLD-3 is written (a small Node script, an npm script, or a separate vitest config), within
  BLD-3's placement rules.
- Test file names, and where the PLUG-4 and SUB-4 flat-config tests live, following the existing
  `*-behavior.test.ts` pattern: a vitest file under `__tests__/` that builds a real flat config and
  lints a fixture project under `__tests__/fixtures/` with `lintFixture` from
  `__tests__/test-utils.ts`, then asserts on the messages (as in `__tests__/ink-behavior.test.ts`).
