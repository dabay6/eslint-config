# Share one dabay6 plugin object and add a /plugin subpath export: implementation plan

**Goal:** Make every export of `@dabay6/eslint-config` hand out one `dabay6` plugin object, and add a
rules-only `@dabay6/eslint-config/plugin` subpath export.

**Architecture:** `src/plugin.ts` keeps defining `dabay6Plugin`, which every preset already registers.
`src/index.ts` stops copying it: it attaches `configs` to that same object, non-enumerable, and exports
it. `src/plugin.ts` gains a default export and becomes a second tsup entry, so both `dist/index.js` and
`dist/plugin.js` import the plugin from one shared chunk. Two scripts under `scripts/`, run in the CI
`build` job, check the built package at runtime and its declaration files at compile time.

**Spec:** docs/specs/2026-11-05-plugin-subpath-export-design.md

**Implements:** PLUG-1, PLUG-1a, PLUG-1b, PLUG-2, PLUG-3, PLUG-4, SUB-1, SUB-2, SUB-3, SUB-4, BLD-1, BLD-2, BLD-2a, BLD-3, BLD-4, BLD-5, DOC-1, DOC-2, DOC-3

## Global constraints

- `configs` attributes on the shared plugin: `enumerable: false`, `writable: true`, `configurable: true`, value the `configs` object itself (PLUG-1b).
- Presets kept on `configs`: `base`, `biomeCompat`, `disableUnsafe`, `html`, `ink`, `preact`, `react`, `relaxTests`, `tailwind`, `typescript`, `zod`, each a getter returning a fresh array (PLUG-2).
- `./plugin` export conditions: `types` → `./dist/plugin.d.ts`, `default` → `./dist/plugin.js` (SUB-1).
- `/plugin` types are supported under `node16`, `nodenext` and `bundler`, not `node10` (SUB-1).
- `eslint.config.mjs` is not changed (BLD-5).
- The change ships as a `feat:` change, a minor version, not a breaking one (DOC-3).

## Decisions

- **`configs` is attached with `Object.assign(dabay6Plugin, { configs })`, then made non-enumerable
  with `Object.defineProperty(plugin, 'configs', { enumerable: false })`.** My call. `Object.assign`
  into the shared object (not a new one) gives the `Dabay6Plugin` type without a cast, and copies the
  `configs` reference without running its getters. Redefining only `enumerable` keeps the
  `writable: true` and `configurable: true` that the assignment created, which matches PLUG-1b.
- **The `/plugin` entry is `src/plugin.ts` itself, with a new `export default dabay6Plugin`.** My
  call: no extra entry file to keep in step.
- **`Dabay6RulesPlugin` is a new type in `src/types/dabay6-rules-plugin.type.ts`:**
  `Omit<ESLint.Plugin, 'configs'> & Required<Pick<ESLint.Plugin, 'rules'>>`. My call, to meet SUB-3
  under the one-exported-type-per-file rule.
- **The dist checks live in `scripts/` as `.mjs` files.** My call. A `.ts` file outside
  `tsconfig.json` fails this repo's type-aware lint. Adding it to `tsconfig.json` would make
  `npm run typecheck` need a built `dist`, and BLD-5 forbids touching `eslint.config.mjs`. The
  compile-time check (BLD-2a) is therefore a `// @ts-check` JavaScript file, compiled by
  `tsconfig.dist.json` with `allowJs` and `checkJs`, using JSDoc `@type` and `@ts-expect-error`.
- **The runtime check (BLD-3) is `scripts/check-dist.mjs`, run by a new `check:dist` npm script.** It
  uses `node:assert/strict`, and a child `node --input-type=module --eval` process for the
  `/plugin`-only import. The child resolves the package by self-reference from the repository root.
- **PLUG-4 uses `calculateConfigForFile`, not a lint run.** My call: loading the config is where ESLint
  throws "Cannot redefine plugin", and it avoids a type-aware parse of a fixture file. SUB-4 lints
  text with the default parser, since the rule it turns on needs no type information.
- **`meta.version` is not added.** My call: nothing requires it.

## Review focus

- **How this plan was linted.** `plan_submit` lints in a scratch copy of the branch commit, which has
  no `dist`. This repo's `eslint.config.mjs` imports `./dist/index.js`, so ESLint can't load there,
  and BLD-5 forbids changing it. So submit reports the blocks as not linted. Before submitting, the
  session applied every block to a throwaway copy with `node_modules` and a fresh build, and ran
  everything there. `eslint` and `biome check` on all the changed files were clean, and so were
  `typecheck`, `typecheck:dist`, `check:dist`, `lint` and the full vitest suite (55 files, 556
  tests). The build made `dist/plugin.js` (128 B) and one shared `chunk-*.js`. Deleting one
  `@ts-expect-error` line made `typecheck:dist` fail, which proves the type check is live.

- **The build copies the plugin into both entries** (BLD-1, SUB-2). No vitest test can see it, because
  vitest runs the source. It is pinned by `scripts/check-dist.mjs` (Task 3), which asserts
  `rulesOnly === dabay6` through the package's own `exports`.
- **`/plugin` alone pulls in the presets** if a later change makes `src/plugin.ts` import a preset
  module. Pinned by the child-process assertion in `scripts/check-dist.mjs` (Task 3).
- **The `Dabay6Plugin` type degrades to `any` or an index signature in `dist/index.d.ts`** (PLUG-3).
  Pinned by the `@ts-expect-error` lines in `scripts/check-dist-types.mjs` (Task 3): a degraded type
  makes the expected error disappear, which fails `typecheck:dist`.
- **A preset getter runs early.** If `configs` were copied member by member, each getter would run once
  at import time. Pinned by the existing `returns a fresh array on each access` tests in
  `__tests__/index.test.ts`, which Task 1 keeps passing.
- **`dabay6Plugin` is mutated at module load.** Vitest isolates modules per test file, so the existing
  suites each see one evaluation. Pinned by Task 1's descriptor test, which runs in the same suite
  setup as the rest.

### Task 1: Share one plugin object between the default export and the presets

**Implements:** PLUG-1, PLUG-1a, PLUG-1b, PLUG-2, PLUG-3, PLUG-4, BLD-4

**Test:** `npx vitest run __tests__/plugin-identity.test.ts`

**Files:**
- Create: `__tests__/plugin-identity.test.ts`
- Modify: `src/index.ts`

**Interfaces:**
- Consumes: `dabay6Plugin` (`src/plugin.ts`), `withTypescript` (`src/typescript.ts`), the `Dabay6Plugin` type.
- Produces: the root default export, which is now `dabay6Plugin` itself, with a non-enumerable `configs`.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/plugin-identity.test.ts
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import dabay6, { withTypescript } from '@/index.ts';
import { dabay6Plugin } from '@/plugin.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

const PRESET_NAMES = [
  'base',
  'biomeCompat',
  'disableUnsafe',
  'html',
  'ink',
  'preact',
  'react',
  'relaxTests',
  'tailwind',
  'typescript',
  'zod',
];

describe('dabay6 plugin identity', () => {
  test('the default export is the plugin object the presets register', () => {
    expect(dabay6).toBe(dabay6Plugin);

    const registered = withTypescript({ tsconfigRootDir: ROOT })
      .map((block) => {
        return block.plugins?.dabay6;
      })
      .filter((plugin) => {
        return plugin !== undefined;
      });

    expect(registered.length).toBeGreaterThan(0);
    for (const plugin of registered) {
      expect(plugin).toBe(dabay6);
    }
  });

  test('configs is attached non-enumerable, writable and configurable', () => {
    expect(Object.keys(dabay6).sort()).toEqual(['meta', 'rules']);
    expect(Object.getOwnPropertyDescriptor(dabay6, 'configs')).toMatchObject({
      configurable: true,
      enumerable: false,
      writable: true,
    });
  });

  test('configs keeps every preset', () => {
    expect(Object.keys(dabay6.configs).sort()).toEqual([...PRESET_NAMES].sort());
  });

  test('registering the default export next to a preset loads without a redefine error', async () => {
    const overrideConfig = [...withTypescript({ tsconfigRootDir: ROOT }), { plugins: { dabay6 } }];
    const eslint = new ESLint({
      cwd: ROOT,
      overrideConfig: overrideConfig as ESLint.Options['overrideConfig'],
      overrideConfigFile: true,
    });
    const config = (await eslint.calculateConfigForFile('src/example.ts')) as { rules: Record<string, unknown> };

    expect(
      Object.keys(config.rules).some((ruleId) => {
        return ruleId.startsWith('dabay6/');
      })
    ).toBe(true);
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

```sh
npx vitest run __tests__/plugin-identity.test.ts
```

Expected: FAIL. The default export is a copy, so `toBe(dabay6Plugin)` fails, `Object.keys` includes
`configs`, and `calculateConfigForFile` throws `Cannot redefine plugin "dabay6"`.

- [ ] **Step 3: Attach `configs` to the shared plugin**

```ts edit path=src/index.ts
<<<<<<< find
// Dabay6Plugin replaces ESLint.Plugin's loose `configs` index signature with the
// precise `configs` shape (built from the same factory ReturnTypes), so no cast
// is needed and each member keeps its type + JSDoc for consumer IntelliSense.
const plugin: Dabay6Plugin = {
  ...dabay6Plugin,
  configs,
};

export default plugin;
=======
// `configs` is attached to the one shared `dabay6Plugin`, never to a copy: the
// presets register that same object under `dabay6`, and ESLint rejects two
// different objects under one plugin name ("Cannot redefine plugin").
// Dabay6Plugin replaces ESLint.Plugin's loose `configs` index signature with the
// precise `configs` shape (built from the same factory ReturnTypes), so no cast
// is needed and each member keeps its type + JSDoc for consumer IntelliSense.
const plugin: Dabay6Plugin = Object.assign(dabay6Plugin, { configs });

// Hide `configs` from enumeration (spread, Object.keys, JSON, deep walkers).
// Each preset block holds this plugin, and each `configs` getter builds fresh
// preset blocks, so a walker that followed `configs` would never terminate.
// Redefining only `enumerable` keeps the writable/configurable the assign set.
Object.defineProperty(plugin, 'configs', { enumerable: false });

export default plugin;
>>>>>>> replace
```

- [ ] **Step 4: Run the task's tests and the existing index tests**

```sh
npx vitest run __tests__/plugin-identity.test.ts __tests__/index.test.ts
```

Expected: PASS, every test in both files.

- [ ] **Step 5: Typecheck and run the full suite**

```sh
npm run typecheck && npm test
```

Expected: both exit 0.

- [ ] **Step 6: Commit**

```sh
git add __tests__/plugin-identity.test.ts src/index.ts
git commit -m "feat: share one dabay6 plugin object across exports" -m "* Attach configs to the plugin the presets register, so registering the default export next to a preset no longer fails with Cannot redefine plugin
* Make configs non-enumerable on the default export: reading dabay6.configs is unchanged, but spreads and Object.keys no longer list it"
```

Expected: one commit on `feat/plugin-subpath-export`; the commit-msg hook passes.

### Task 2: Add the rules-only /plugin subpath export

**Implements:** SUB-1, SUB-3, SUB-4, BLD-1, BLD-4

**Test:** `npx vitest run __tests__/plugin-subpath.test.ts`

**Files:**
- Create: `__tests__/plugin-subpath.test.ts`
- Create: `src/types/dabay6-rules-plugin.type.ts`
- Modify: `src/plugin.ts`
- Modify: `package.json`
- Modify: `tsup.config.ts`

**Interfaces:**
- Consumes: `dabay6Plugin` and its rule modules.
- Produces: `export default dabay6Plugin` from `src/plugin.ts`; the `Dabay6RulesPlugin` type; the
  `./plugin` entry in `package.json` `exports`; `dist/plugin.js` and `dist/plugin.d.ts` from the build.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/plugin-subpath.test.ts
import { ESLint } from 'eslint';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import rulesOnly, { dabay6Plugin } from '@/plugin.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

const PACKAGE_JSON = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  exports: Record<string, unknown>;
};

describe('/plugin subpath', () => {
  test('package.json exports ./plugin with types and default conditions', () => {
    expect(PACKAGE_JSON.exports['./plugin']).toEqual({
      default: './dist/plugin.js',
      types: './dist/plugin.d.ts',
    });
  });

  test('the /plugin entry default-exports the shared plugin', () => {
    expect(rulesOnly).toBe(dabay6Plugin);
    expect(Object.keys(rulesOnly.rules)).toContain('no-namespace');
  });

  test('registering only /plugin lints with a dabay6 rule', async () => {
    const eslint = new ESLint({
      cwd: ROOT,
      overrideConfig: [
        {
          files: ['**/*.js'],
          plugins: { dabay6: rulesOnly },
          rules: { 'dabay6/no-namespace': 'error' },
        },
      ],
      overrideConfigFile: true,
    });
    const [result] = await eslint.lintText('import * as path from "node:path";\n\nexport default path;\n', {
      filePath: 'src/sample.js',
    });

    expect(
      result.messages.map((message) => {
        return message.ruleId;
      })
    ).toContain('dabay6/no-namespace');
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

```sh
npx vitest run __tests__/plugin-subpath.test.ts
```

Expected: FAIL. `package.json` has no `./plugin` export, and `src/plugin.ts` has no default export,
so `rulesOnly` is `undefined`.

- [ ] **Step 3: Add the rules-only plugin type**

```ts path=src/types/dabay6-rules-plugin.type.ts
import type { ESLint } from 'eslint';

/**
 * The dabay6 plugin as the rules-only `@dabay6/eslint-config/plugin` entry
 * exposes it: an `ESLint.Plugin` whose `rules` is always present. It declares
 * no `configs`, because importing only `/plugin` does not load the presets.
 *
 * @see {@link Dabay6Plugin} for the root default export's type, with the presets
 */
export type Dabay6RulesPlugin = Omit<ESLint.Plugin, 'configs'> & Required<Pick<ESLint.Plugin, 'rules'>>;
```

- [ ] **Step 4: Type the plugin and default-export it**

```ts edit path=src/plugin.ts
<<<<<<< find
import type { ESLint } from 'eslint';

import descriptiveGenericName from './rules/descriptive-generic-name.ts';
=======
import type { Dabay6RulesPlugin } from './types/dabay6-rules-plugin.type.ts';

import descriptiveGenericName from './rules/descriptive-generic-name.ts';
>>>>>>> replace
<<<<<<< find
/** The dabay6 custom-rules plugin (namespaced `dabay6/` by the configs). */
export const dabay6Plugin: ESLint.Plugin = {
=======
/**
 * The dabay6 custom-rules plugin (namespaced `dabay6/` by the configs). This is
 * the one plugin object the package hands out: every preset registers it, the
 * root entry attaches `configs` to it and default-exports it, and the
 * `@dabay6/eslint-config/plugin` entry default-exports it rules-only.
 */
export const dabay6Plugin: Dabay6RulesPlugin = {
>>>>>>> replace
<<<<<<< find
    'type-file-in-types-folder': typeFileInTypesFolder,
  },
};
=======
    'type-file-in-types-folder': typeFileInTypesFolder,
  },
};

export default dabay6Plugin;
>>>>>>> replace
```

- [ ] **Step 5: Export the subpath and build it as a second entry**

```json edit path=package.json
<<<<<<< find
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  },
=======
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./plugin": {
      "types": "./dist/plugin.d.ts",
      "default": "./dist/plugin.js"
    }
  },
>>>>>>> replace
```

```ts edit path=tsup.config.ts
<<<<<<< find
  entry: ['src/index.ts'],
=======
  // Two entries, one shared chunk: tsup splits ESM builds by default, so the
  // dabay6 plugin object is defined once and both entries import it.
  entry: ['src/index.ts', 'src/plugin.ts'],
>>>>>>> replace
```

- [ ] **Step 6: Run the task's tests**

```sh
npx vitest run __tests__/plugin-subpath.test.ts __tests__/plugin-identity.test.ts
```

Expected: PASS, every test in both files.

- [ ] **Step 7: Build and confirm one shared plugin module**

```sh
npm run build && ls dist && grep -l "type-file-in-types-folder" dist/*.js
```

Expected: `dist` lists `index.js`, `index.d.ts`, `plugin.js`, `plugin.d.ts` and at least one
`chunk-*.js`. The `grep` names exactly one file, a `chunk-*.js`, not `index.js` and `plugin.js`
both: the plugin object is defined once.

- [ ] **Step 8: Typecheck and run the full suite**

```sh
npm run typecheck && npm test
```

Expected: both exit 0.

- [ ] **Step 9: Commit**

```sh
git add __tests__/plugin-subpath.test.ts src/types/dabay6-rules-plugin.type.ts src/plugin.ts package.json tsup.config.ts
git commit -m "feat: add a rules-only plugin subpath export"
```

Expected: one commit; the commit-msg hook passes.

### Task 3: Check the built package's plugin identity and types in CI

**Implements:** SUB-2, BLD-2, BLD-2a, BLD-3, BLD-5

**Files:**
- Create: `scripts/check-dist.mjs`
- Create: `scripts/check-dist-types.mjs`
- Modify: `tsconfig.dist.json`
- Modify: `package.json`
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: the built `dist/` through the package's own `exports` (`@dabay6/eslint-config` and
  `@dabay6/eslint-config/plugin`).
- Produces: the `check:dist` npm script; a `typecheck:dist` that also compiles the type assertions;
  a CI `build` job step that runs `check:dist`.

- [ ] **Step 1: Add the runtime check**

```js path=scripts/check-dist.mjs
/**
 * Checks the built package (BLD-3): the root default export, every plugin the
 * `typescript` preset registers, and the `/plugin` export are one object, and
 * importing only `/plugin` does not load the presets. Run after `npm run build`.
 * Both entries are imported by package name, through `package.json` `exports`,
 * so a missing `dist` or a broken exports map fails the import.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

import dabay6, { withTypescript } from '@dabay6/eslint-config';
import rulesOnly from '@dabay6/eslint-config/plugin';

assert.equal(rulesOnly, dabay6, 'the /plugin export must be the same object as the root default export');

/** Every plugin object the `typescript` preset registers under `dabay6`. */
const registered = withTypescript()
  .map((block) => {
    return block.plugins?.dabay6;
  })
  .filter((plugin) => {
    return plugin !== undefined;
  });

assert.ok(registered.length > 0, 'the typescript preset must register the dabay6 plugin');
for (const plugin of registered) {
  assert.equal(plugin, dabay6, 'every preset must register the root default export');
}

/** Module source for a fresh process that imports only `/plugin` and reports whether `configs` is present. */
const ISOLATED_IMPORT = [
  'const { default: plugin } = await import("@dabay6/eslint-config/plugin");',
  'process.stdout.write(String("configs" in plugin));',
].join('\n');

/** `'true'` or `'false'`: whether `configs` exists when nothing but `/plugin` was imported. */
const isolatedHasConfigs = execFileSync(process.execPath, ['--input-type=module', '--eval', ISOLATED_IMPORT], {
  encoding: 'utf8',
});

assert.equal(isolatedHasConfigs, 'false', 'importing only /plugin must not load the presets');

process.stdout.write('dist check passed\n');
```

- [ ] **Step 2: Add the compile-time type check**

```js path=scripts/check-dist-types.mjs
// @ts-check
/**
 * Compile-time guard for the published declaration files (BLD-2a). It is
 * compiled by `npm run typecheck:dist`, never run. Each `@ts-expect-error`
 * fails the compile when its expected error disappears, which is how a type
 * that degraded to `any` or an index signature shows up.
 */
import dabay6 from '@dabay6/eslint-config';
import rulesOnly from '@dabay6/eslint-config/plugin';

/**
 * The `typescript` preset keeps its factory's precise return type (PLUG-3).
 *
 * @type {ReturnType<typeof import('@dabay6/eslint-config').withTypescript>}
 */
export const typescriptPreset = dabay6.configs.typescript;

/**
 * The `html` preset keeps its factory's precise return type (PLUG-3).
 *
 * @type {ReturnType<typeof import('@dabay6/eslint-config').withHtml>}
 */
export const htmlPreset = dabay6.configs.html;

/**
 * Not `any`: a precise preset type is not assignable to `number`.
 *
 * @type {number}
 */
// @ts-expect-error -- fails to compile only if configs.typescript degraded to any
export const presetIsNotAny = dabay6.configs.typescript;

/** No index signature: an unknown preset name is a compile error. */
// @ts-expect-error -- fails to compile only if configs gained an index signature
export const unknownPreset = dabay6.configs.notAPreset;

/**
 * `/plugin`'s `rules` is required: its type has no `undefined` (SUB-3).
 *
 * @type {NonNullable<import('eslint').ESLint.Plugin['rules']>}
 */
export const pluginRules = rulesOnly.rules;

/** `/plugin`'s type declares no `configs` (SUB-3). */
// @ts-expect-error -- fails to compile only if the rules-only type declares configs
export const pluginConfigs = rulesOnly.configs;
```

- [ ] **Step 3: Compile both entries and the type check in `typecheck:dist`**

```jsonc edit path=tsconfig.dist.json
<<<<<<< find
// `skipLibCheck` is deliberately false: the declaration file under test *is* the
// lib being checked. Run after `npm run build`.
{
  "compilerOptions": {
=======
// `skipLibCheck` is deliberately false: the declaration file under test *is* the
// lib being checked. Run after `npm run build`.
//
// scripts/check-dist-types.mjs imports both entries by package name and asserts
// their types with JSDoc and @ts-expect-error, so it needs allowJs + checkJs.
{
  "compilerOptions": {
    "allowJs": true,
    "checkJs": true,
>>>>>>> replace
<<<<<<< find
  "files": ["dist/index.d.ts"]
=======
  "files": ["dist/index.d.ts", "dist/plugin.d.ts", "scripts/check-dist-types.mjs"]
>>>>>>> replace
```

- [ ] **Step 4: Add the `check:dist` script and run it in the CI build job**

```json edit path=package.json
<<<<<<< find
    "typecheck:dist": "tsc -p tsconfig.dist.json",
=======
    "typecheck:dist": "tsc -p tsconfig.dist.json",
    "check:dist": "node scripts/check-dist.mjs",
>>>>>>> replace
```

```yaml edit path=.github/workflows/ci.yml
<<<<<<< find
      # The published .d.ts must resolve under `moduleResolution: bundler`, not
      # just the nodenext this repo compiles with. See tsconfig.dist.json.
      - run: npm run typecheck:dist
=======
      # The published .d.ts must resolve under `moduleResolution: bundler`, not
      # just the nodenext this repo compiles with. See tsconfig.dist.json.
      - run: npm run typecheck:dist
      # The built root and /plugin entries must hand out one dabay6 plugin
      # object, and /plugin alone must not load the presets.
      - run: npm run check:dist
>>>>>>> replace
```

- [ ] **Step 5: Run both checks against a fresh build**

```sh
npm run build && npm run typecheck:dist && npm run check:dist
```

Expected: all three exit 0; `check:dist` prints `dist check passed`.

- [ ] **Step 6: Prove the checks fail when they should**

```sh
rm -rf dist && npm run check:dist; echo "exit $?"
```

Expected: `ERR_MODULE_NOT_FOUND` for `@dabay6/eslint-config`, then a non-zero exit (a missing `dist`
fails, never skips).

```sh
npm run build && cp scripts/check-dist-types.mjs scripts/check-dist-types.mjs.bak && sed -i '/configs gained an index signature/d' scripts/check-dist-types.mjs && npm run typecheck:dist; echo "exit $?"; mv scripts/check-dist-types.mjs.bak scripts/check-dist-types.mjs
```

Expected: `error TS2339: Property 'notAPreset' does not exist on type 'Configs'`, then a non-zero
exit. That proves the file is really type-checked. The `mv` restores the file. Then
`npm run typecheck:dist` exits 0 again.

- [ ] **Step 7: Lint the repo, unchanged dogfood config included**

```sh
git diff --quiet HEAD -- eslint.config.mjs && npm run lint
```

Expected: exit 0. `eslint.config.mjs` is unchanged (BLD-5), and the two scripts pass the base JS rules.

- [ ] **Step 8: Commit**

```sh
git add scripts/check-dist.mjs scripts/check-dist-types.mjs tsconfig.dist.json package.json .github/workflows/ci.yml
git commit -m "ci: check the built package's plugin identity and types"
```

Expected: one commit; the commit-msg hook passes.

### Task 4: Document the /plugin subpath and the shared plugin object

**Implements:** DOC-1, DOC-2, DOC-3

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: the `./plugin` export (Task 2) and the shared default export (Task 1).
- Produces: README rows and a usage section.

- [ ] **Step 1: Update the Exports table and add the rules-only usage**

````md edit path=README.md
<<<<<<< find
| `default` | plugin | The `dabay6` plugin object: the custom rules plus the `configs` presets |
=======
| `default` | plugin | The `dabay6` plugin object: the custom rules plus the `configs` presets. It is the same object every preset registers, so adding it to `plugins` next to a preset is safe |
| `@dabay6/eslint-config/plugin` (default) | plugin | The same `dabay6` plugin, rules only; importing it does not load the presets. See [Using the rules without the presets](#using-the-rules-without-the-presets) |
>>>>>>> replace
<<<<<<< find
`WithReactOptions`, `WithTypescriptOptions`, `WithWorkspaceOptions`,
`WithZodOptions`.
=======
`WithReactOptions`, `WithTypescriptOptions`, `WithWorkspaceOptions`,
`WithZodOptions`.

### Using the rules without the presets

To turn on individual `dabay6/` rules in your own config, without the presets,
import the rules-only plugin from the `/plugin` subpath:

```js
// eslint.config.mjs
import dabay6 from '@dabay6/eslint-config/plugin';

export default [
  {
    plugins: { dabay6 },
    rules: { 'dabay6/no-namespace': 'error' },
  },
];
```

It is the same plugin object the presets register, so you can mix it with
`dabay6.configs.*` without a `Cannot redefine plugin` error. Its TypeScript
types need `moduleResolution` set to `node16`, `nodenext` or `bundler`. The
older `node` (`node10`) resolution ignores `exports` and cannot see the subpath.
>>>>>>> replace
````

- [ ] **Step 2: Check the README renders the new section and links**

```sh
grep -n "Using the rules without the presets\|@dabay6/eslint-config/plugin" README.md
```

Expected: the table row, the anchor link in it, the `###` heading and the import line.

- [ ] **Step 3: Commit**

```sh
git add README.md
git commit -m "docs: document the plugin subpath and shared plugin object"
```

Expected: one commit; the commit-msg hook passes. The branch's `feat:` commits (Tasks 1 and 2)
carry the minor version under release-please, and Task 1's body notes that `configs` is no longer
enumerable (DOC-3).
