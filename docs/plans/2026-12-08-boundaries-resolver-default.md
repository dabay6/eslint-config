# Boundary factories resolve aliased imports by default: implementation plan

**Goal:** `withArchitecture` and `withModularity` check aliased imports, and relative imports written without an extension, with no resolver settings from the user, through one tsconfig rule in `boundariesBlock` that `withWorkspace` shares.

**Architecture:** All three boundary factories already build their config block with the internal function `boundariesBlock` (src/boundaries-block.ts). The rule that picks the resolver's tsconfig moves out of `withWorkspace` into that function, which now always writes the `import/resolver` setting, refuses a named tsconfig that is not a file, and asks the TypeScript resolver itself whether it can load the tsconfig. Each factory only passes its `tsconfigPath` and its own name down.

**Spec:** docs/specs/2026-12-08-boundaries-resolver-default-design.md

**Implements:** RES-*, TST-*, DOC-*, REL-*

## Global constraints

- Every commit that changes `src/` is a `fix:` commit. No commit on the branch is a `feat:` or carries a breaking-change marker (REL-1).
- No factory other than the three boundary factories writes `import/resolver`. `withTypescript` and `withVue` do not change (RES-6).
- For the same options and a tsconfig that exists and loads, `withWorkspace` returns the same config as today (RES-4).
- `boundariesBlock` and its options type stay internal: `src/index.ts` exports neither (RES-7).
- The existing behavior tests keep their assertions: `architecture-behavior.test.ts`, the behavior part of `modularity.test.ts`, `workspace-behavior.test.ts` and `workspace-mechanism.test.ts` (TST-7).
- The resolver setting is `{ typescript: { alwaysTryTypes: true, project: <path> } }`, or `{ typescript: { alwaysTryTypes: true } }` when there is no tsconfig (RES-2).
- The default tsconfig is the first of `<rootDir>/tsconfig.json` and `<rootDir>/jsconfig.json` that exists, and the two names are written once (RES-1a).
- No new dependency: `eslint-import-resolver-typescript` 4.4.5 is already one.
- US spelling, and no machine name or other repository named in any committed file.

## Decisions made in this plan

Each is the session's call, on a point the spec leaves to the builder.

- **New fixtures, none extended.** The new tests get fixture folders of their own under `__tests__/fixtures/`: `arch-alias`, `arch-alias-extends`, `arch-alias-references`, `mod-alias`, `arch-alias-js`, `vue-arch`, `tsconfig-extends-missing` and `config-both`. The existing fixtures stay as they are, so the existing behavior tests cannot be disturbed (TST-7). The alias fixtures use `"moduleResolution": "Bundler"`, which is what a project that writes imports without an extension uses.
- **The two default file names live in `src/config-files.ts`,** a module that holds only the `CONFIG_FILES` constant, like `src/test-globs.ts` holds `TEST_GLOBS`. `src/alias-map.ts` and `src/boundaries-block.ts` both import it.
- **`boundariesBlock` learns the factory's name from a new required option, `factory`.** Each factory passes its own name (`'withArchitecture'`, `'withModularity'`, `'withWorkspace'`), and every error the block throws starts with it.
- **The error wording.** For a named path that is not a file: ``<factory>: `tsconfigPath` points at "<path>", which is not a file. It must name one tsconfig or jsconfig file, not a folder or a glob pattern.`` For a tsconfig the resolver cannot load: ``<factory>: the TypeScript resolver could not load "<path>" (<the resolver's message, when it gave one>). Fix that file, or name another with `tsconfigPath`.``
- **The probe imports `resolve` from `eslint-import-resolver-typescript` by name.** It resolves `./<the tsconfig's file name>` from a file named `__dabay6-resolver-probe__.ts` in the tsconfig's folder, a file that never has to exist. This was run against the repository's own fixtures before the plan was written: it finds a good tsconfig, one whose `include` does not cover the probe file, one with comments, and a `jsconfig.json`; it reports a tsconfig cut off mid-file as not found; and it throws for a missing `extends` file.
- **A default file has to be a file.** A folder named `tsconfig.json` at `rootDir` is skipped, by the same check a named path gets.
- **The new behavior tests sit in one new file,** `__tests__/boundaries-alias-behavior.test.ts`, and the helper `expectDependencyViolation` in `__tests__/test-utils.ts` carries TST-10's check for all of them.
- **The `references` layout is linted with a parser-only block,** not `withTypescript`. Its root tsconfig lists no files, so the preset's type-aware parser cannot lint it as it stands. TST-1b allows this.
- **TST-8's two tests point at files in this repository:** `tsconfig.dist.json` at the root for the relative case, and `__tests__/fixtures/workspace/tsconfig.json` for the absolute one.
- **`workspace.test.ts` keeps its own copy of the resolver-setting type.** The new tests in `architecture.test.ts` and `modularity.test.ts` read a block's resolver tsconfig through one helper, `resolverProjectOf` in `__tests__/test-utils.ts`. The four existing reads in `workspace.test.ts` are not moved to it: TST-6 says those tests change only as TST-8 says, which is the file each one points at.
- **A guard test for RES-6:** `withTypescript` and `withVue` are asserted to write no `import/resolver` setting. It passes before and after the change.
- **The guide pages get an options table and a "Resolving imports" section each.** The `.vue` example block is on the boundaries page, and the modularity page gives the list and links to it.
- **Commands call the tools directly:** `node_modules/.bin/vitest run`, `tsc --noEmit`, `tsup`, `biome check .` and `eslint .` are what the npm scripts `test`, `typecheck`, `build` and `lint` run. Calling them directly also works in a shell where `npm` is wrapped by a helper.
- **The plan's code was tried before it was written here.** In a scratch copy outside the repository, the new behavior tests failed against today's code for the reason TST-3 names (11 tests, each `expected 0 to be greater than 0`), and with the code below the whole suite, the type check, the build and the lint passed. The run TST-3 asks the builder to record is still the one made on the branch in Task 1.

## Review focus

Most likely first. None of these has a test in this plan, and each says why.

- **The probe and the plugin use different copies of the resolver's code.** The probe imports the package's ESM entry; the boundaries plugin loads its CommonJS entry by name, from the linted file's folder and then from its own helper package. In a flat install both are the same version, 4.4.5. In an install where the plugin finds another major version, what the plugin accepts may differ from what the probe saw. No test can lay out a second install tree here; the guide pages say what to install (DOC-1).
- **The resolver caches a parsed tsconfig for the life of the process.** In a long-lived ESLint server, a tsconfig that failed the probe may keep failing after it is fixed, until the server restarts. The probe and the plugin each have their own cache, so the probe cannot poison the plugin's. Not tested: it needs a file changed mid-process, and the cache is the resolver's own.
- **With no tsconfig at all, the resolver looks for one in the working directory,** not in `rootDir`. The test for that case (`alias-none`) only checks that the setting has no `project`. What the resolver then finds depends on where ESLint runs, as it does for `withWorkspace` today.
- **A `tsconfigPath` that names a real file that is not a tsconfig,** such as a `package.json`, passes both checks and gives no aliases. The spec asks for a file that exists and loads, and this is one.
- **Windows paths.** The path rule uses `path.join` and `path.isAbsolute`, as `withWorkspace` did, and the tests build their expected paths the same way. CI runs on Linux only, so a Windows-only difference would not show.
- **The probe runs once per config build.** It cost about 10 ms the first time and under 1 ms after in the check made before this plan. Nothing measures it in CI.
- **Hand-written `import/resolver` blocks in the owner's projects.** A block after the factory still wins for the keys it sets, and one before it loses `project` to the factory. No test pins the `project` case, as the spec says; the pull request description says what to do (Task 4).

### Task 1: The shared tsconfig rule in the boundaries block

**Implements:** RES-1, RES-1a, RES-2, RES-4, RES-5, RES-5a, RES-5b, RES-5c, RES-6, RES-7, TST-1, TST-1a, TST-1b, TST-2, TST-2a, TST-3, TST-4, TST-5, TST-6, TST-7, TST-8, TST-9, TST-10, DOC-3

**Test:** `node_modules/.bin/vitest run __tests__/boundaries-block.test.ts __tests__/boundaries-alias-behavior.test.ts __tests__/workspace.test.ts __tests__/workspace-mechanism.test.ts __tests__/workspace-behavior.test.ts __tests__/architecture-behavior.test.ts __tests__/modularity.test.ts __tests__/alias-map.test.ts`

**Files:**

- Create: the fixture folders `arch-alias`, `arch-alias-extends`, `arch-alias-references`, `mod-alias`, `arch-alias-js`, `vue-arch`, `tsconfig-extends-missing` and `config-both` under `__tests__/fixtures/`
- Create: `__tests__/boundaries-alias-behavior.test.ts`
- Create: `src/config-files.ts`
- Modify: `__tests__/test-utils.ts`, `__tests__/boundaries-block.test.ts`, `__tests__/workspace-mechanism.test.ts`, `__tests__/workspace.test.ts`
- Modify: `src/alias-map.ts`, `src/boundaries-block.ts`, `src/types/boundaries-block-options.type.ts`, `src/workspace.ts`, `src/types/with-workspace-options.type.ts`, `src/architecture.ts`, `src/modularity.ts`

**Interfaces:**

- Consumes: `resolve` and the type `TypeScriptResolverOptions` from `eslint-import-resolver-typescript`; `CONFIG_FILES`, until now a private constant of `src/alias-map.ts`.
- Produces: `CONFIG_FILES` exported from `src/config-files.ts`. `boundariesBlock` with the options `factory: string` (required) and `tsconfigPath?: string`, and without `resolverProject`; it always sets `settings['import/resolver']` and throws an error that starts with `<factory>: ` for a named tsconfig that is not a file or a tsconfig the resolver cannot load. `expectDependencyViolation(messages)` in `__tests__/test-utils.ts`. In this task `withArchitecture` and `withModularity` pass only their name, so they get the default tsconfig; Task 2 adds their option.

- [ ] **Step 1: Write the fixtures and the failing tests**

The fixtures. Every forbidden import sits in a file of its own (TST-10).

```ts path=__tests__/fixtures/arch-alias/src/hooks/use-count.ts
// Allowed: hooks -> store, written with the alias
import { store } from '@/store/app.store.ts';

export const useCount = () => { return store.count; };
```

```ts path=__tests__/fixtures/arch-alias/src/store/app.store.ts
export const store = { count: 0 };
```

```ts path=__tests__/fixtures/arch-alias/src/store/bad-alias-bare.store.ts
// DISALLOWED: store -> hooks, written with the alias and no extension
import { useCount } from '@/hooks/use-count';

export const bad = () => { return useCount(); };
```

```ts path=__tests__/fixtures/arch-alias/src/store/bad-alias.store.ts
// DISALLOWED: store -> hooks, written with the alias
import { useCount } from '@/hooks/use-count.ts';

export const bad = () => { return useCount(); };
```

```ts path=__tests__/fixtures/arch-alias/src/store/bad-relative-bare.store.ts
// DISALLOWED: store -> hooks, written as a relative path with no extension
import { useCount } from '../hooks/use-count';

export const bad = () => { return useCount(); };
```

```json path=__tests__/fixtures/arch-alias/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

```json path=__tests__/fixtures/arch-alias-extends/config/tsconfig.base.json
{
  "compilerOptions": {
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "paths": { "@/*": ["../src/*"] }
  }
}
```

```ts path=__tests__/fixtures/arch-alias-extends/src/hooks/use-count.ts
// Allowed: hooks -> store, written with the alias
import { store } from '@/store/app.store.ts';

export const useCount = () => { return store.count; };
```

```ts path=__tests__/fixtures/arch-alias-extends/src/store/app.store.ts
export const store = { count: 0 };
```

```ts path=__tests__/fixtures/arch-alias-extends/src/store/bad-alias.store.ts
// DISALLOWED: store -> hooks, written with the alias
import { useCount } from '@/hooks/use-count.ts';

export const bad = () => { return useCount(); };
```

```json path=__tests__/fixtures/arch-alias-extends/tsconfig.json
{
  "extends": "./config/tsconfig.base.json",
  "include": ["src"]
}
```

```ts path=__tests__/fixtures/arch-alias-references/src/hooks/use-count.ts
// Allowed: hooks -> store, written with the alias
import { store } from '@/store/app.store.ts';

export const useCount = () => { return store.count; };
```

```ts path=__tests__/fixtures/arch-alias-references/src/store/app.store.ts
export const store = { count: 0 };
```

```ts path=__tests__/fixtures/arch-alias-references/src/store/bad-alias.store.ts
// DISALLOWED: store -> hooks, written with the alias
import { useCount } from '@/hooks/use-count.ts';

export const bad = () => { return useCount(); };
```

```json path=__tests__/fixtures/arch-alias-references/tsconfig.app.json
{
  "compilerOptions": {
    "composite": true,
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "emitDeclarationOnly": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

```json path=__tests__/fixtures/arch-alias-references/tsconfig.json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }]
}
```

```json path=__tests__/fixtures/mod-alias/package.json
{
  "name": "mod-alias-fixture",
  "private": true,
  "type": "module",
  "imports": {
    "#billing/*": "./src/billing/*"
  }
}
```

```ts path=__tests__/fixtures/mod-alias/src/billing/billing.ts
export const rate = 1;
```

```ts path=__tests__/fixtures/mod-alias/src/billing/internal/calc.ts
export const calc = () => { return 1; };
```

```ts path=__tests__/fixtures/mod-alias/src/orders/bad-alias.ts
// DISALLOWED: module -> another module's internals, written with the tsconfig alias
import { calc } from '@/billing/internal/calc.ts';

export const bad = calc();
```

```ts path=__tests__/fixtures/mod-alias/src/orders/bad-hash.ts
// DISALLOWED: module -> another module's internals, written with the package.json imports alias
import { calc } from '#billing/internal/calc.ts';

export const bad = calc();
```

```ts path=__tests__/fixtures/mod-alias/src/orders/orders.ts
// Allowed: module -> another module's public root, written with the alias
import { rate } from '@/billing/billing.ts';

export const total = rate;
```

```json path=__tests__/fixtures/mod-alias/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

```json path=__tests__/fixtures/arch-alias-js/jsconfig.json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

```js path=__tests__/fixtures/arch-alias-js/src/hooks/use-count.js
// Allowed: hooks -> store, written with the alias
import { store } from '@/store/app.store.js';

export const useCount = () => { return store.count; };
```

```js path=__tests__/fixtures/arch-alias-js/src/store/app.store.js
export const store = { count: 0 };
```

```js path=__tests__/fixtures/arch-alias-js/src/store/bad-alias.store.js
// DISALLOWED: store -> hooks, written with the alias
import { useCount } from '@/hooks/use-count.js';

export const bad = () => { return useCount(); };
```

```ts path=__tests__/fixtures/vue-arch/src/app/main.ts
export const main = () => { return 'main'; };
```

```vue path=__tests__/fixtures/vue-arch/src/components/card/card.vue
<script setup lang="ts">
const label = 'card';
</script>

<template>
  <p>{{ label }}</p>
</template>
```

```vue path=__tests__/fixtures/vue-arch/src/context/bad-alias.vue
<script setup lang="ts">
// DISALLOWED: context -> app, an aliased import of a .ts file written inside a .vue file
import { main } from '@/app/main.ts';

const label = main();
</script>

<template>
  <p>{{ label }}</p>
</template>
```

```ts path=__tests__/fixtures/vue-arch/src/store/bad-alias-vue-bare.store.ts
// DISALLOWED: store -> component, an aliased import of a .vue file with no extension
import Card from '@/components/card/card';

export const bad = Card;
```

```ts path=__tests__/fixtures/vue-arch/src/store/bad-alias-vue.store.ts
// DISALLOWED: store -> component, an aliased import of a .vue file
import Card from '@/components/card/card.vue';

export const bad = Card;
```

```ts path=__tests__/fixtures/vue-arch/src/store/bad-relative-vue.store.ts
// DISALLOWED: store -> component, a relative import of a .vue file
import Card from '../components/card/card.vue';

export const bad = Card;
```

```json path=__tests__/fixtures/vue-arch/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

```json path=__tests__/fixtures/tsconfig-extends-missing/tsconfig.json
{
  "extends": "./missing.base.json"
}
```

```json path=__tests__/fixtures/config-both/jsconfig.json
{}
```

```json path=__tests__/fixtures/config-both/tsconfig.json
{}
```

The helper that every new forbidden-import test uses. It fails on a `Resolve error` message, so no test can pass on a resolver failure (TST-10).

```ts edit path=__tests__/test-utils.ts
<<<<<<< find
import { ESLint } from 'eslint';
=======
import { ESLint, type Linter } from 'eslint';
>>>>>>> replace
<<<<<<< find
/** Return the options object (element `[1]`) of the first block that defines `ruleName`. */
=======
/**
 * Assert `messages` holds a real `boundaries/dependencies` violation: at least
 * one message, every one from that rule, and none a resolver failure, which the
 * plugin reports under the same rule id as a message starting `Resolve error`.
 */
export const expectDependencyViolation = (messages: Linter.LintMessage[]) => {
  expect(messages.length).toBeGreaterThan(0);

  for (const message of messages) {
    expect(message.ruleId).toBe('boundaries/dependencies');
    expect(message.message).not.toMatch(/^Resolve error/);
  }
};

/** Return the options object (element `[1]`) of the first block that defines `ruleName`. */
>>>>>>> replace
```

The behavior tests (TST-1, TST-1a, TST-1b, TST-2, TST-2a, TST-4, TST-9, and the RES-6 guard).

```ts path=__tests__/boundaries-alias-behavior.test.ts
import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { parser } from 'typescript-eslint';
import { describe, expect, test } from 'vitest';

import { withArchitecture } from '@/architecture.ts';
import { withModularity } from '@/modularity.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';

import { expectDependencyViolation, lintBoundaries } from './test-utils.ts';

/** The resolver `extensions` list the guide gives for `.vue` imports written without the extension. */
const VUE_EXTENSIONS = ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'];

const fixture = (name: string) => {
  return fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
};

/** `boundaries/*` messages for `relPath`, linted with `withTypescript` and `withArchitecture` and nothing else. */
const architectureErrors = async (name: string, relPath: string) => {
  const root = fixture(name);
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: root }),
    ...withArchitecture({ rootDir: root }),
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(root, overrideConfig, relPath);
};

/** `boundaries/*` messages for `relPath`, linted with `withTypescript` and `withModularity` and nothing else. */
const modularityErrors = async (relPath: string) => {
  const root = fixture('mod-alias');
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: root }),
    ...withModularity({ rootDir: root }),
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(root, overrideConfig, relPath);
};

/** `boundaries/*` messages for `relPath` in the Vue fixture, with optional blocks after the factory. */
const vueErrors = async (relPath: string, after: unknown[] = []) => {
  const root = fixture('vue-arch');
  const overrideConfig = [
    ...withVue({ tsconfigRootDir: root }),
    ...withArchitecture({ rootDir: root }),
    ...after,
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(root, overrideConfig, relPath);
};

describe('withArchitecture: aliased and extension-less imports', () => {
  test('allows an aliased import in an allowed direction', async () => {
    expect(await architectureErrors('arch-alias', 'src/hooks/use-count.ts')).toEqual([]);
  });

  test('reports a forbidden import written with the alias', async () => {
    expectDependencyViolation(await architectureErrors('arch-alias', 'src/store/bad-alias.store.ts'));
  });

  test('reports a forbidden import written with the alias and no extension', async () => {
    expectDependencyViolation(await architectureErrors('arch-alias', 'src/store/bad-alias-bare.store.ts'));
  });

  test('reports a forbidden relative import written with no extension', async () => {
    expectDependencyViolation(await architectureErrors('arch-alias', 'src/store/bad-relative-bare.store.ts'));
  });

  test('reports a forbidden aliased import when `paths` comes through `extends` from another folder', async () => {
    expect(await architectureErrors('arch-alias-extends', 'src/hooks/use-count.ts')).toEqual([]);
    expectDependencyViolation(await architectureErrors('arch-alias-extends', 'src/store/bad-alias.store.ts'));
  });

  // The root tsconfig of this layout (the one Vite generates) lists no files, so
  // `withTypescript`'s type-aware parser cannot lint it as it stands. A block that
  // sets only the parser stands in for the preset, as the spec allows.
  test('reports a forbidden aliased import when the root tsconfig holds only `references`', async () => {
    const root = fixture('arch-alias-references');
    const overrideConfig = [
      { files: ['**/*.ts'], languageOptions: { parser } },
      ...withArchitecture({ rootDir: root }),
    ] as ESLint.Options['overrideConfig'];

    expect(await lintBoundaries(root, overrideConfig, 'src/hooks/use-count.ts')).toEqual([]);
    expectDependencyViolation(await lintBoundaries(root, overrideConfig, 'src/store/bad-alias.store.ts'));
  });
});

describe('withModularity: aliased imports', () => {
  test('allows an aliased import of another module public root', async () => {
    expect(await modularityErrors('src/orders/orders.ts')).toEqual([]);
  });

  test('reports an aliased import of another module internals', async () => {
    expectDependencyViolation(await modularityErrors('src/orders/bad-alias.ts'));
  });

  test('reports a package.json `imports` alias into another module internals', async () => {
    expectDependencyViolation(await modularityErrors('src/orders/bad-hash.ts'));
  });
});

describe('a JavaScript project with only a jsconfig.json', () => {
  const root = fixture('arch-alias-js');
  const overrideConfig = withArchitecture({ rootDir: root }) as ESLint.Options['overrideConfig'];

  test('allows an aliased import in an allowed direction with the factory as the whole config', async () => {
    expect(await lintBoundaries(root, overrideConfig, 'src/hooks/use-count.js')).toEqual([]);
  });

  test('reports a forbidden aliased import with the factory as the whole config', async () => {
    expectDependencyViolation(await lintBoundaries(root, overrideConfig, 'src/store/bad-alias.store.js'));
  });
});

describe('the presets', () => {
  test('withTypescript and withVue write no import/resolver setting of their own', () => {
    const blocks = [
      ...withTypescript({ tsconfigRootDir: fixture('arch-alias') }),
      ...withVue({ tsconfigRootDir: fixture('vue-arch') }),
    ];

    expect(
      blocks.some((block) => {
        return block.settings?.['import/resolver'] !== undefined;
      })
    ).toBe(false);
  });
});

describe('withArchitecture after withVue', () => {
  test('still reports a forbidden relative import of a .vue file', async () => {
    expectDependencyViolation(await vueErrors('src/store/bad-relative-vue.store.ts'));
  });

  test('reports a forbidden aliased import of a .vue file', async () => {
    expectDependencyViolation(await vueErrors('src/store/bad-alias-vue.store.ts'));
  });

  test('reports a forbidden aliased import written inside a .vue file', async () => {
    expectDependencyViolation(await vueErrors('src/context/bad-alias.vue'));
  });

  test('checks a .vue import written with no extension only once `extensions` lists .vue', async () => {
    const extensionsBlock = {
      name: 'vue-arch/resolver-extensions',
      settings: { 'import/resolver': { typescript: { extensions: VUE_EXTENSIONS } } },
    };

    expect(await vueErrors('src/store/bad-alias-vue-bare.store.ts')).toEqual([]);
    expectDependencyViolation(await vueErrors('src/store/bad-alias-vue-bare.store.ts', [extensionsBlock]));
  });
});
```

The rule, tested once against `boundariesBlock` (TST-5). The two existing tests stay, with the new `factory` option added to their calls.

```ts path=__tests__/boundaries-block.test.ts
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { boundariesBlock } from '@/boundaries-block.ts';

const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));

/** Absolute path of a file or folder under the fixtures folder. */
const at = (...parts: string[]) => {
  return path.join(FIXTURES, ...parts);
};

/** Build a block for `rootDir` (and `tsconfigPath`, when given) with nothing else in it. */
const build = (rootDir: string, tsconfigPath?: string) => {
  return boundariesBlock({
    elements: [],
    factory: 'withTest',
    ignore: [],
    name: 'dabay6/test',
    rootDir,
    rules: [],
    tsconfigPath,
  });
};

/** The `import/resolver` setting of the block built for `rootDir` and `tsconfigPath`. */
const resolverOf = (rootDir: string, tsconfigPath?: string) => {
  return build(rootDir, tsconfigPath)[0].settings!['import/resolver'];
};

describe('boundariesBlock', () => {
  test('assembles a single boundaries block with plugin, settings, and the dependencies rule', () => {
    const cfg = boundariesBlock({
      elements: [{ pattern: ['src/global/**'], type: 'global' }],
      factory: 'withTest',
      ignore: ['@scope/**'],
      name: 'dabay6/test',
      rootDir: '/abs/root',
      rules: [{ allow: [{ to: { type: 'global' } }], from: [{ type: 'global' }] }],
    });
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block).toBeDefined();
    expect(block!.plugins?.boundaries).toBeDefined();
    expect(block!.settings!['boundaries/root-path']).toBe('/abs/root');
    expect(block!.settings!['boundaries/ignore']).toEqual(['@scope/**']);
    expect(block!.settings!['boundaries/elements']).toHaveLength(1);

    const dependencies = block!.rules!['boundaries/dependencies'] as ['error', { default: string; rules: unknown[] }];

    expect(dependencies[0]).toBe('error');
    expect(dependencies[1].default).toBe('disallow');
    expect(dependencies[1].rules).toHaveLength(1);
  });

  test('does not use the deprecated element-types or no-private rules', () => {
    const cfg = build('/r');
    const block = cfg.find((c) => { return c.name === 'dabay6/test' });

    expect(block!.rules!['boundaries/element-types']).toBeUndefined();
    expect(block!.rules!['boundaries/no-private']).toBeUndefined();
  });
});

describe('boundariesBlock resolver: which tsconfig it follows', () => {
  test('a relative tsconfigPath resolves under rootDir', () => {
    expect(resolverOf(at('alias-extends'), 'tsconfig.base.json')).toEqual({
      typescript: { alwaysTryTypes: true, project: at('alias-extends', 'tsconfig.base.json') },
    });
  });

  test('an absolute tsconfigPath is used as given', () => {
    expect(resolverOf(at('alias-none'), at('workspace', 'tsconfig.json'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('workspace', 'tsconfig.json') },
    });
  });

  test('with no tsconfigPath, a tsconfig.json at rootDir is the default', () => {
    expect(resolverOf(at('arch-app'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('arch-app', 'tsconfig.json') },
    });
  });

  test('with no tsconfigPath and only a jsconfig.json at rootDir, that file is the default', () => {
    expect(resolverOf(at('alias-js'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('alias-js', 'jsconfig.json') },
    });
  });

  test('with both default files at rootDir, tsconfig.json wins', () => {
    expect(resolverOf(at('config-both'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('config-both', 'tsconfig.json') },
    });
  });

  test('with neither default file at rootDir, the resolver is set with no project and nothing throws', () => {
    expect(resolverOf(at('alias-none'))).toEqual({ typescript: { alwaysTryTypes: true } });
  });

  test('the block has no files key, so the resolver applies to every file it lints', () => {
    expect(build(at('arch-app'))[0].files).toBeUndefined();
  });

  test('a tsconfig with comments and trailing commas does not throw', () => {
    expect(resolverOf(at('ts-jsonc'))).toEqual({
      typescript: { alwaysTryTypes: true, project: at('ts-jsonc', 'tsconfig.json') },
    });
  });
});

describe('boundariesBlock resolver: what it refuses', () => {
  /** The message of the error building a block for `rootDir` and `tsconfigPath` throws. */
  const errorOf = (rootDir: string, tsconfigPath?: string) => {
    try {
      build(rootDir, tsconfigPath);
    } catch (error) {
      return (error as Error).message;
    }

    return undefined;
  };

  test('a tsconfigPath that names a missing file throws, naming the factory, the path and the option', () => {
    const message = errorOf(at('arch-app'), 'tsconfig.missing.json');

    expect(message).toMatch(/^withTest: /);
    expect(message).toContain(at('arch-app', 'tsconfig.missing.json'));
    expect(message).toContain('tsconfigPath');
  });

  test('a tsconfigPath that names a folder throws, naming the path', () => {
    expect(errorOf(at('arch-app'), 'src')).toContain(at('arch-app', 'src'));
  });

  test('a tsconfigPath written as a glob pattern throws, naming the path, even when the pattern matches files', () => {
    expect(errorOf(at('alias-extends'), 'tsconfig*.json')).toContain(at('alias-extends', 'tsconfig*.json'));
  });

  test('a default tsconfig cut off mid-file throws, naming the path', () => {
    const message = errorOf(at('alias-broken'));

    expect(message).toMatch(/^withTest: /);
    expect(message).toContain(at('alias-broken', 'tsconfig.json'));
  });

  test('a tsconfig whose extends file is missing throws, naming the path and the resolver message', () => {
    const message = errorOf(at('tsconfig-extends-missing'));

    expect(message).toMatch(/^withTest: /);
    expect(message).toContain(at('tsconfig-extends-missing', 'tsconfig.json'));
    expect(message).toContain('Tsconfig not found');
  });
});
```

`workspace-mechanism.test.ts` loses its hand-written resolver block and keeps its assertions, so it now exercises the resolver `boundariesBlock` writes (TST-7).

```ts edit path=__tests__/workspace-mechanism.test.ts
<<<<<<< find
// `eslint-plugin-import-x`'s own rules). Task 3 must reuse this exact resolver
// setting and this file-path-per-package element shape.
=======
// `eslint-plugin-import-x`'s own rules). `boundariesBlock` writes that setting
// itself, pointed at `<rootDir>/tsconfig.json`, so this test adds no resolver
// block of its own.
>>>>>>> replace
<<<<<<< find
    ...boundariesBlock({ elements, ignore: [], name: 'dabay6/workspace-test', rootDir: ROOT, rules }),
    {
      name: 'dabay6/workspace-test-resolver',
      settings: {
        'import/resolver': {
          typescript: {
            alwaysTryTypes: true,
            project: `${ROOT}/tsconfig.json`,
          },
        },
      },
    },
  ] as ESLint.Options['overrideConfig'];
=======
    ...boundariesBlock({
      elements,
      factory: 'withTest',
      ignore: [],
      name: 'dabay6/workspace-test',
      rootDir: ROOT,
      rules,
    }),
  ] as ESLint.Options['overrideConfig'];
>>>>>>> replace
```

`workspace.test.ts`: the relative and the absolute case point at real files (TST-8), and a new test checks the error's first words (TST-6).

```ts edit path=__tests__/workspace.test.ts
<<<<<<< find
    const cfg = withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: 'tsconfig.eslint.json' });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as ImportResolverSettings).typescript.project;

    expect(project).toBe(path.join(ROOT, 'tsconfig.eslint.json'));
=======
    const cfg = withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: 'tsconfig.dist.json' });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as ImportResolverSettings).typescript.project;

    expect(project).toBe(path.join(ROOT, 'tsconfig.dist.json'));
>>>>>>> replace
<<<<<<< find
    const abs = path.resolve(ROOT, 'packages', 'tsconfig.base.json');
=======
    const abs = path.resolve(ROOT, '__tests__', 'fixtures', 'workspace', 'tsconfig.json');
>>>>>>> replace
<<<<<<< find
  test('publicApiImports block globs cover both TS and JS files', () => {
=======
  test('a tsconfigPath that names no file throws an error that starts with the factory name', () => {
    expect(() => {
      return withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: 'tsconfig.missing.json' });
    }).toThrow(/^withWorkspace: .*tsconfig\.missing\.json/);
  });

  test('publicApiImports block globs cover both TS and JS files', () => {
>>>>>>> replace
```

- [ ] **Step 2: Run the tests and see them fail**

```sh
node_modules/.bin/vitest run __tests__/boundaries-block.test.ts __tests__/boundaries-alias-behavior.test.ts __tests__/workspace.test.ts __tests__/workspace-mechanism.test.ts __tests__/workspace-behavior.test.ts __tests__/architecture-behavior.test.ts __tests__/modularity.test.ts __tests__/alias-map.test.ts
```

Expected: FAIL. In `boundaries-alias-behavior.test.ts`, 11 of the 16 tests fail, each with `AssertionError: expected 0 to be greater than 0`: no boundaries error is reported, which is the bug. The other 5 pass. None of those 11 fails on a crash or a parse error. Tests in `boundaries-block.test.ts`, `workspace.test.ts` and `workspace-mechanism.test.ts` fail as well. Keep this output: TST-3 wants it in the pull request description (Task 4).

- [ ] **Step 3: Write the code**

The two default file names, written once (RES-1a).

```ts path=src/config-files.ts
/**
 * Config file names probed, in order, for a project's `baseUrl`/`paths`. Alias
 * discovery (`resolveAliasMap`) and the boundaries resolver default
 * (`boundariesBlock`) both read this list — a single source of truth, so the two
 * never disagree about which file holds a project's aliases.
 */
export const CONFIG_FILES = ['tsconfig.json', 'jsconfig.json'];
```

```ts edit path=src/alias-map.ts
<<<<<<< find
import type { TypescriptConfigApi } from './types/typescript-config-api.type.ts';

/** Conditional-`imports` keys probed, in order, when a target is an object. */
const IMPORT_CONDITIONS = ['default', 'import', 'module', 'require', 'node'];

/** Config file names probed, in order, for `baseUrl`/`paths`. */
const CONFIG_FILES = ['tsconfig.json', 'jsconfig.json'];
=======
import type { TypescriptConfigApi } from './types/typescript-config-api.type.ts';

import { CONFIG_FILES } from './config-files.ts';

/** Conditional-`imports` keys probed, in order, when a target is an object. */
const IMPORT_CONDITIONS = ['default', 'import', 'module', 'require', 'node'];
>>>>>>> replace
```

The block's options: `resolverProject` goes, `factory` and `tsconfigPath` come (RES-1, RES-7, DOC-3).

```ts path=src/types/boundaries-block-options.type.ts
/** Inputs for {@link boundariesBlock}: a pre-built element list + dependencies-rule list. */
export type BoundariesBlockOptions = {
  /** `boundaries/elements` settings value. */
  elements: unknown[];
  /** Name of the factory building the block, e.g. `'withArchitecture'`. Every error the block throws starts with it. */
  factory: string;
  /** Import patterns treated as external (`boundaries/ignore`). */
  ignore: string[];
  /** Config block name, e.g. `'dabay6/architecture'`. */
  name: string;
  /** Anchors `boundaries/root-path` (absolute). */
  rootDir: string;
  /** The `rules` array for `boundaries/dependencies` (each entry: `{ from, allow }` with object selectors). */
  rules: unknown[];
  /**
   * The tsconfig (or jsconfig) whose `paths` aliases the `import/resolver`
   * typescript setting follows. That setting governs how ALL imports resolve to
   * file paths, which is what every `boundaries/elements` pattern matches. A
   * relative path resolves under `rootDir`; an absolute path is used as-is. It
   * must name one file that the resolver can load. Default: the first of
   * `<rootDir>/tsconfig.json` and `<rootDir>/jsconfig.json` that exists; with
   * neither, the resolver runs without a tsconfig.
   */
  tsconfigPath?: string;
};
```

The rule itself (RES-1, RES-1a, RES-2, RES-5, RES-5a, RES-5b).

```ts path=src/boundaries-block.ts
import type { ESLint } from 'eslint';
import { resolve as resolveWithTypescript, type TypeScriptResolverOptions } from 'eslint-import-resolver-typescript';
import boundaries from 'eslint-plugin-boundaries';
import fs from 'node:fs';
import path from 'node:path';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { BoundariesBlockOptions } from './types/boundaries-block-options.type.ts';

import { CONFIG_FILES } from './config-files.ts';

/** File the resolver probe pretends to import from. It never has to exist. */
const PROBE_FILE = '__dabay6-resolver-probe__.ts';

/** Whether `target` is a file on disk. A folder is not, and neither is a path with nothing at it. */
const isFile = (target: string) => {
  return fs.statSync(target, { throwIfNoEntry: false })?.isFile() === true;
};

/**
 * Work out which tsconfig the boundaries resolver follows: `tsconfigPath` when
 * one is given (a relative path resolves under `rootDir`), else the first of
 * {@link CONFIG_FILES} present at `rootDir`, else none. A missing default is not
 * an error: without a tsconfig the resolver still resolves everything except
 * `paths` aliases.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param rootDir - The project root the default files and a relative path sit under.
 * @param tsconfigPath - The file the user named, if any.
 * @returns The tsconfig's path, or `undefined` when there is none.
 * @throws {Error} When `tsconfigPath` was given and is not a file on disk. The
 * resolver drops such a path without a message, which would quietly lose the
 * project's `paths` aliases.
 */
const findTsconfig = (factory: string, rootDir: string, tsconfigPath?: string) => {
  if (tsconfigPath == null) {
    return CONFIG_FILES.map((name) => {
      return path.join(rootDir, name);
    }).find((candidate) => {
      return isFile(candidate);
    });
  }

  const named = path.isAbsolute(tsconfigPath) ? tsconfigPath : path.join(rootDir, tsconfigPath);

  if (!isFile(named)) {
    throw new Error(
      `${factory}: \`tsconfigPath\` points at "${named}", which is not a file. ` +
        'It must name one tsconfig or jsconfig file, not a folder or a glob pattern.'
    );
  }

  return named;
};

/**
 * Ask the TypeScript resolver itself whether it can load `project`, by resolving
 * that file by its own name from its own folder with the options the block is
 * about to write. With a tsconfig it cannot load, the resolver resolves nothing
 * at all, relative imports included, and says nothing — so lint would pass on
 * every forbidden import.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param project - The tsconfig the resolver is about to be given.
 * @param options - The resolver options the block is about to write.
 * @throws {Error} When the resolver throws or does not find the file.
 */
const assertResolverLoads = (factory: string, project: string, options: TypeScriptResolverOptions) => {
  const importer = path.join(path.dirname(project), PROBE_FILE);
  let found = false;
  let reason = '';

  try {
    found = resolveWithTypescript(`./${path.basename(project)}`, importer, options).found;
  } catch (error) {
    reason = error instanceof Error ? ` (${error.message})` : '';
  }

  if (!found) {
    throw new Error(
      `${factory}: the TypeScript resolver could not load "${project}"${reason}. ` +
        'Fix that file, or name another with `tsconfigPath`.'
    );
  }
};

/**
 * Assemble the single `eslint-plugin-boundaries` flat-config block shared by
 * {@link withArchitecture}, {@link withModularity} and {@link withWorkspace}:
 * registers the plugin, emits the `boundaries/*` settings, and wires the modern
 * `boundaries/dependencies` rule (default-disallow). The legacy
 * `element-types`/`no-private` rules, array selectors, and `${...}` templates
 * are deliberately avoided — they emit deprecation warnings on every lint run in
 * eslint-plugin-boundaries v6.
 *
 * The block always sets `import/resolver` to the TypeScript resolver, because
 * the plugin reads no other setting and its fallback resolver knows no aliases
 * and no TypeScript extensions. The resolver follows the tsconfig that
 * `tsconfigPath` names, or the default one at `rootDir` when there is one.
 *
 * @param options - Block name, calling factory, root dir, ignore patterns, pre-built elements/rules, and the tsconfig.
 * @returns A typescript-eslint flat-config array containing one block.
 * @throws {Error} When `tsconfigPath` names no file, or the resolver cannot load the tsconfig.
 */
export const boundariesBlock = ({
  elements,
  factory,
  ignore,
  name,
  rootDir,
  rules,
  tsconfigPath,
}: BoundariesBlockOptions): ConfigArray => {
  const project = findTsconfig(factory, rootDir, tsconfigPath);
  const typescript = project == null ? { alwaysTryTypes: true } : { alwaysTryTypes: true, project };

  if (project != null) {
    assertResolverLoads(factory, project, typescript);
  }

  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    name,
    plugins: { boundaries: boundaries as unknown as ESLint.Plugin },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', rules }],
    },
    settings: {
      'boundaries/elements': elements,
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootDir,
      'import/resolver': { typescript },
    },
  });
};
```

`withWorkspace` passes its option through and no longer works the path out itself (RES-4, RES-5c). Its doc comment names the errors it can now throw, and its option comment gets the new default (DOC-3).

```ts edit path=src/workspace.ts
<<<<<<< find
 * @param options - Root dir, packages root, graph, optional cross-cutting layer(s), scope, public-API toggle, ignores.
 * @returns A typescript-eslint flat-config array.
 */
=======
 * @param options - Root dir, packages root, graph, optional cross-cutting layer(s), scope, public-API toggle, ignores.
 * @returns A typescript-eslint flat-config array.
 * @throws {Error} When the graph or `scope` is misconfigured, `tsconfigPath` names no file, or the resolver
 * cannot load the tsconfig.
 */
>>>>>>> replace
<<<<<<< find
import path from 'node:path';
import tseslint, { type ConfigArray } from 'typescript-eslint';
=======
import tseslint, { type ConfigArray } from 'typescript-eslint';
>>>>>>> replace
<<<<<<< find
  const resolverProject =
    tsconfigPath == null
      ? path.join(rootDir, 'tsconfig.json')
      : path.isAbsolute(tsconfigPath)
        ? tsconfigPath
        : path.join(rootDir, tsconfigPath);

  const { elements, rules } = buildGraph(graph, packagesRoot, crossCutting);
  const blocks = boundariesBlock({ elements, ignore, name: 'dabay6/workspace', resolverProject, rootDir, rules });
=======
  const { elements, rules } = buildGraph(graph, packagesRoot, crossCutting);
  const blocks = boundariesBlock({
    elements,
    factory: 'withWorkspace',
    ignore,
    name: 'dabay6/workspace',
    rootDir,
    rules,
    tsconfigPath,
  });
>>>>>>> replace
```

```ts edit path=src/types/with-workspace-options.type.ts
<<<<<<< find
   * their source, for boundaries classification. A relative path resolves under
   * `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`.
   */
=======
   * their source, for boundaries classification. A relative path resolves under
   * `rootDir`; an absolute path is used as-is. It must name one file. Default:
   * the first of `<rootDir>/tsconfig.json` and `<rootDir>/jsconfig.json` that
   * exists; with neither, imports resolve without a tsconfig.
   */
>>>>>>> replace
```

`withArchitecture` and `withModularity` pass their name. With that they already get the default tsconfig, which is the fix.

```ts edit path=src/architecture.ts
<<<<<<< find
  return boundariesBlock({ elements, ignore, name: 'dabay6/architecture', rootDir, rules });
=======
  return boundariesBlock({
    elements,
    factory: 'withArchitecture',
    ignore,
    name: 'dabay6/architecture',
    rootDir,
    rules,
  });
>>>>>>> replace
```

```ts edit path=src/modularity.ts
<<<<<<< find
  return boundariesBlock({ elements, ignore, name: 'dabay6/modularity', rootDir, rules });
=======
  return boundariesBlock({
    elements,
    factory: 'withModularity',
    ignore,
    name: 'dabay6/modularity',
    rootDir,
    rules,
  });
>>>>>>> replace
```

- [ ] **Step 4: Run the tests and see them pass**

```sh
node_modules/.bin/vitest run __tests__/boundaries-block.test.ts __tests__/boundaries-alias-behavior.test.ts __tests__/workspace.test.ts __tests__/workspace-mechanism.test.ts __tests__/workspace-behavior.test.ts __tests__/architecture-behavior.test.ts __tests__/modularity.test.ts __tests__/alias-map.test.ts
```

Expected: PASS, all 8 test files, with all 16 tests of `boundaries-alias-behavior.test.ts` passing.

- [ ] **Step 5: Run the project's checks**

```sh
node_modules/.bin/tsc --noEmit
```

Expected: no output, exit code 0.

```sh
node_modules/.bin/tsup && node_modules/.bin/biome check . && node_modules/.bin/eslint .
```

Expected: the build succeeds, biome ends with `No fixes applied.`, and eslint prints nothing.

```sh
node_modules/.bin/vitest run
```

Expected: every test file passes.

- [ ] **Step 6: Format, check and commit**

```sh
yak stack format && yak stack check
```

Expected: nothing to format, and no problem reported in the changed files.

```sh
git add __tests__ src && git commit -m "fix: resolve aliased imports in boundary checks" -m "* Always point the boundaries plugin at the TypeScript resolver, so
  aliased imports and imports without an extension are checked
* Share one rule for the resolver's tsconfig between all three
  boundary factories, with a jsconfig as the second default
* Fail the config build when a named tsconfig is not a file or the
  resolver cannot load the tsconfig

Refs #11"
```

Expected: one commit, and the commit hooks pass.

### Task 2: The `tsconfigPath` option on `withArchitecture` and `withModularity`

**Implements:** RES-3, TST-6, DOC-3

**Test:** `node_modules/.bin/vitest run __tests__/architecture.test.ts __tests__/modularity.test.ts`

**Files:**

- Modify: `__tests__/test-utils.ts`, `__tests__/architecture.test.ts`, `__tests__/modularity.test.ts`
- Modify: `src/types/with-architecture-options.type.ts`, `src/types/with-modularity-options.type.ts`, `src/architecture.ts`, `src/modularity.ts`

**Interfaces:**

- Consumes: `boundariesBlock`'s `tsconfigPath` and `factory` options from Task 1, and the `arch-alias-references` fixture from Task 1, whose `tsconfig.app.json` is a real second tsconfig.
- Produces: `tsconfigPath?: string` on `WithArchitectureOptions` and `WithModularityOptions`, with the same name and meaning as `withWorkspace`'s. Each factory passes it to `boundariesBlock`. `resolverProjectOf(cfg, name)` in `__tests__/test-utils.ts`, which reads a named block's resolver tsconfig.

- [ ] **Step 1: Write the failing tests**

Both test files read the block's resolver tsconfig through one helper, so the shape of the setting is written once for them.

```ts edit path=__tests__/test-utils.ts
<<<<<<< find
type ConfigBlock = { files?: unknown; name?: string; rules?: Record<string, unknown> };
type RuleTuple = ['error', Record<string, unknown>];
=======
type ConfigBlock = {
  files?: unknown;
  name?: string;
  rules?: Record<string, unknown>;
  settings?: Record<string, unknown>;
};
type ImportResolverSettings = { typescript: { project?: string } };
type RuleTuple = ['error', Record<string, unknown>];
>>>>>>> replace
<<<<<<< find
/** Return the options object (element `[1]`) of the first block that defines `ruleName`. */
=======
/** The tsconfig the `import/resolver` setting of the block named `name` points the TypeScript resolver at. */
export const resolverProjectOf = (cfg: ConfigBlock[], name: string) => {
  const block = cfg.find((c) => {
    return c.name === name;
  });

  return (block!.settings!['import/resolver'] as ImportResolverSettings).typescript.project;
};

/** Return the options object (element `[1]`) of the first block that defines `ruleName`. */
>>>>>>> replace
```

Each factory gets a test that its `tsconfigPath` reaches the block, and a test that the error for a missing file starts with that factory's name (TST-6).

```ts edit path=__tests__/architecture.test.ts
<<<<<<< find
import { describe, expect, test } from 'vitest';

import { DABAY6_ARCHITECTURE_LAYERS, withArchitecture } from '@/architecture.ts';

type Element = { capture?: string[]; mode?: string; pattern: string[]; type: string };
=======
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { DABAY6_ARCHITECTURE_LAYERS, withArchitecture } from '@/architecture.ts';

import { resolverProjectOf } from './test-utils.ts';

type Element = { capture?: string[]; mode?: string; pattern: string[]; type: string };
>>>>>>> replace
<<<<<<< find
    }).toThrow(/exactly one/);
  });
});
=======
    }).toThrow(/exactly one/);
  });
});

describe('withArchitecture tsconfigPath', () => {
  const root = fileURLToPath(new URL('./fixtures/arch-alias-references', import.meta.url));

  test('tsconfigPath reaches the block: the resolver project is the file named', () => {
    const cfg = withArchitecture({ rootDir: root, tsconfigPath: 'tsconfig.app.json' });

    expect(resolverProjectOf(cfg, 'dabay6/architecture')).toBe(path.join(root, 'tsconfig.app.json'));
  });

  test('a tsconfigPath that names no file throws an error that starts with the factory name', () => {
    expect(() => {
      return withArchitecture({ rootDir: root, tsconfigPath: 'tsconfig.missing.json' });
    }).toThrow(/^withArchitecture: .*tsconfig\.missing\.json/);
  });
});
>>>>>>> replace
```

```ts edit path=__tests__/modularity.test.ts
<<<<<<< find
import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
=======
import type { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
>>>>>>> replace
<<<<<<< find
import { lintBoundaries } from './test-utils.ts';
=======
import { lintBoundaries, resolverProjectOf } from './test-utils.ts';
>>>>>>> replace
<<<<<<< find
const boundaryErrors = async (relPath: string) => {
=======
describe('withModularity tsconfigPath', () => {
  const root = fileURLToPath(new URL('./fixtures/arch-alias-references', import.meta.url));

  test('tsconfigPath reaches the block: the resolver project is the file named', () => {
    const cfg = withModularity({ rootDir: root, tsconfigPath: 'tsconfig.app.json' });

    expect(resolverProjectOf(cfg, 'dabay6/modularity')).toBe(path.join(root, 'tsconfig.app.json'));
  });

  test('a tsconfigPath that names no file throws an error that starts with the factory name', () => {
    expect(() => {
      return withModularity({ rootDir: root, tsconfigPath: 'tsconfig.missing.json' });
    }).toThrow(/^withModularity: .*tsconfig\.missing\.json/);
  });
});

const boundaryErrors = async (relPath: string) => {
>>>>>>> replace
```

- [ ] **Step 2: Run the tests and see them fail**

```sh
node_modules/.bin/vitest run __tests__/architecture.test.ts __tests__/modularity.test.ts
```

Expected: FAIL, 4 tests: in each file the `project` is the default `tsconfig.json` and not `tsconfig.app.json`, and nothing throws for `tsconfig.missing.json`, because the option is not passed on yet.

- [ ] **Step 3: Write the code**

The option, with its doc comment (RES-3, DOC-3).

```ts path=src/types/with-architecture-options.type.ts
import type { LayerSpec } from './layer-spec.type.ts';

/** Options for {@link withArchitecture}. */
export type WithArchitectureOptions = {
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
  /** The layer graph. Defaults to `DABAY6_ARCHITECTURE_LAYERS`. */
  layers?: Record<string, LayerSpec>;
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /**
   * The tsconfig (or jsconfig) whose `paths` aliases the boundaries plugin
   * follows when it resolves an import to a file, so that an aliased import
   * (`@/store/app.store.ts`) is matched to its layer.
   * A relative path resolves under `rootDir`; an absolute path is used as-is. It
   * must name one file. Default: the first of `<rootDir>/tsconfig.json` and
   * `<rootDir>/jsconfig.json` that exists; with neither, imports resolve without
   * a tsconfig, which covers everything except `paths` aliases.
   */
  tsconfigPath?: string;
};
```

```ts path=src/types/with-modularity-options.type.ts
/** Options for {@link withModularity}. */
export type WithModularityOptions = {
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /**
   * The tsconfig (or jsconfig) whose `paths` aliases the boundaries plugin
   * follows when it resolves an import to a file, so that an aliased import
   * (`@/billing/internal/calc.ts`) is matched to its module.
   * A relative path resolves under `rootDir`; an absolute path is used as-is. It
   * must name one file. Default: the first of `<rootDir>/tsconfig.json` and
   * `<rootDir>/jsconfig.json` that exists; with neither, imports resolve without
   * a tsconfig, which covers everything except `paths` aliases.
   */
  tsconfigPath?: string;
};
```

Each factory passes it on.

```ts edit path=src/architecture.ts
<<<<<<< find
 * @param options - Root dir, optional src root, layer graph (defaults to the standard graph), and ignore patterns.
 * @returns A typescript-eslint flat-config array.
 */
export const withArchitecture = ({
=======
 * Imports are resolved with the TypeScript resolver, so aliased imports and
 * imports written without an extension are checked like any other.
 *
 * @param options - Root dir, optional src root, layer graph (defaults to the standard graph), ignore patterns,
 * and the tsconfig the resolver follows.
 * @returns A typescript-eslint flat-config array.
 * @throws {Error} When a layer is misconfigured, `tsconfigPath` names no file, or the resolver cannot load
 * the tsconfig.
 */
export const withArchitecture = ({
>>>>>>> replace
<<<<<<< find
  rootDir,
  src = 'src',
}: WithArchitectureOptions): ConfigArray => {
=======
  rootDir,
  src = 'src',
  tsconfigPath,
}: WithArchitectureOptions): ConfigArray => {
>>>>>>> replace
<<<<<<< find
    name: 'dabay6/architecture',
    rootDir,
    rules,
  });
=======
    name: 'dabay6/architecture',
    rootDir,
    rules,
    tsconfigPath,
  });
>>>>>>> replace
```

```ts edit path=src/modularity.ts
<<<<<<< find
 * @param options - Root dir, optional src root, and ignore patterns.
 * @returns A typescript-eslint flat-config array.
 */
export const withModularity = ({ ignore = [], rootDir, src = 'src' }: WithModularityOptions): ConfigArray => {
=======
 * Imports are resolved with the TypeScript resolver, so aliased imports and
 * imports written without an extension are checked like any other.
 *
 * @param options - Root dir, optional src root, ignore patterns, and the tsconfig the resolver follows.
 * @returns A typescript-eslint flat-config array.
 * @throws {Error} When `tsconfigPath` names no file, or the resolver cannot load the tsconfig.
 */
export const withModularity = ({
  ignore = [],
  rootDir,
  src = 'src',
  tsconfigPath,
}: WithModularityOptions): ConfigArray => {
>>>>>>> replace
<<<<<<< find
    name: 'dabay6/modularity',
    rootDir,
    rules,
  });
=======
    name: 'dabay6/modularity',
    rootDir,
    rules,
    tsconfigPath,
  });
>>>>>>> replace
```

- [ ] **Step 4: Run the tests and see them pass**

```sh
node_modules/.bin/vitest run __tests__/architecture.test.ts __tests__/modularity.test.ts
```

Expected: PASS, both test files.

- [ ] **Step 5: Run the project's checks**

```sh
node_modules/.bin/tsc --noEmit
```

Expected: no output, exit code 0.

```sh
node_modules/.bin/tsup && node_modules/.bin/biome check . && node_modules/.bin/eslint . && node scripts/check-dist.mjs && node_modules/.bin/tsc -p tsconfig.dist.json
```

Expected: the build succeeds, biome ends with `No fixes applied.`, eslint prints nothing, and the last two print `dist check passed` and nothing.

```sh
node_modules/.bin/vitest run
```

Expected: every test file passes.

- [ ] **Step 6: Format, check and commit**

```sh
yak stack format && yak stack check
```

Expected: nothing to format, and no problem reported in the changed files.

```sh
git add __tests__ src && git commit -m "fix: let layer and module checks name their tsconfig" -m "* Add the tsconfig path option the workspace factory already has, so
  a project whose aliases live in another tsconfig can name it

Refs #11"
```

Expected: one commit, and the commit hooks pass.

### Task 3: The guide pages

**Implements:** DOC-1, DOC-2

**Test:** `grep -q 'tsconfigPath' site/guide/boundaries.md && grep -q 'tsconfigPath' site/guide/modularity.md && grep -q 'jsconfig.json' site/guide/workspace.md && node_modules/.bin/cspell --no-progress site/guide/boundaries.md site/guide/modularity.md site/guide/workspace.md`

**Files:**

- Modify: `site/guide/boundaries.md`, `site/guide/modularity.md`, `site/guide/workspace.md`

**Interfaces:**

- Consumes: the behavior Tasks 1 and 2 built: the option, its default, the two errors, and the `.vue` limit with the `extensions` list that TST-9 pins.
- Produces: an options table and a "Resolving imports" section on the boundaries and modularity pages, and the corrected `tsconfigPath` row and resolver note on the workspace page.

- [ ] **Step 1: See the check fail**

```sh
grep -q 'tsconfigPath' site/guide/boundaries.md && grep -q 'tsconfigPath' site/guide/modularity.md && grep -q 'jsconfig.json' site/guide/workspace.md && node_modules/.bin/cspell --no-progress site/guide/boundaries.md site/guide/modularity.md site/guide/workspace.md
```

Expected: FAIL at the first `grep`: `site/guide/boundaries.md` does not mention `tsconfigPath` yet.

- [ ] **Step 2: Write the pages**

`site/guide/boundaries.md` gets an options table and the section (DOC-1).

````md edit path=site/guide/boundaries.md
<<<<<<< find
      widgets: { path: 'widgets/(*)/*', encapsulated: true, canImport: ['global'] },
    },
  }),
];
```
=======
      widgets: { path: 'widgets/(*)/*', encapsulated: true, canImport: ['global'] },
    },
  }),
];
```

`withArchitecture` options:

| Option | Meaning |
|--------|---------|
| `rootDir` | the project's root folder, usually `import.meta.dirname`; layer patterns and the default tsconfig are found under it (required) |
| `src` | source root under `rootDir`. Default `'src'` |
| `layers` | the layer graph. Default `DABAY6_ARCHITECTURE_LAYERS` |
| `ignore` | import patterns boundaries treats as external. Default `[]` |
| `tsconfigPath` | the tsconfig (or jsconfig) whose `paths` aliases the plugin follows when it resolves an import. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no tsconfig. See [Resolving imports](#resolving-imports) |

## Resolving imports

The plugin can only check an import once it knows which file the import points
at. `withArchitecture` sets that up itself: it resolves imports with
[`eslint-import-resolver-typescript`](https://github.com/import-js/eslint-import-resolver-typescript).
So an import written through an alias (`@/store/app.store.ts`, or a package.json
`imports` alias that starts with `#`) and a relative import written without its
extension (`../store/app.store`) are checked like any other. The plugin
could not resolve either kind before, and you write no resolver settings of
your own. See [Import paths](/guide/import-paths) for the two kinds of alias.

- **Which tsconfig.** `tsconfigPath` decides which file's `paths` aliases the
  plugin follows. The preset's `tsconfigRootDir` does not: it belongs to the
  type-aware rules. With no `tsconfigPath`, the plugin uses
  `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no
  tsconfig.
- **No tsconfig at `rootDir`.** With neither file there, imports resolve without
  a tsconfig. That covers everything except `paths` aliases, so a project whose
  aliases live in another file names it:
  `withArchitecture({ rootDir, tsconfigPath: 'tsconfig.paths.json' })`.
- **Errors.** A `tsconfigPath` that names no file is an error when the config is
  built. `tsconfigPath` names one file, so a folder or a glob pattern is an
  error too. A tsconfig the resolver cannot load is also an error: one cut off
  mid-file, or one whose `extends` file is missing.
- **`.vue` files.** An import of a `.vue` file is checked only when its
  extension is written (`@/components/card/card.vue`). To check imports that
  leave it off, add a block after the factory that sets the resolver's
  `extensions`. Give the full list, because it replaces the resolver's own:

  ```js
  export default [
    ...withVue({ tsconfigRootDir: import.meta.dirname }),
    ...withArchitecture({ rootDir: import.meta.dirname }),
    {
      settings: {
        'import/resolver': {
          typescript: { extensions: ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'] },
        },
      },
    },
  ];
  ```

- **`Resolve error: unable to load resolver "typescript"`.** The plugin loads
  the resolver by name, and your package manager did not put it where the plugin
  looks. Install it in your project at major version 4, the one this package
  uses: `npm install -D eslint-import-resolver-typescript@4`.
>>>>>>> replace
````

`site/guide/modularity.md` gets the same, with the `.vue` block linked and not repeated (DOC-1).

```md edit path=site/guide/modularity.md
<<<<<<< find
| `module-internal` | `src/(*)/(*)/**` | any module root, `types`, own siblings | only its own module |
=======
| `module-internal` | `src/(*)/(*)/**` | any module root, `types`, own siblings | only its own module |

Options:

| Option | Meaning |
|--------|---------|
| `rootDir` | the project's root folder, usually `import.meta.dirname`; module patterns and the default tsconfig are found under it (required) |
| `src` | source root under `rootDir`. Default `'src'` |
| `ignore` | import patterns boundaries treats as external. Default `[]` |
| `tsconfigPath` | the tsconfig (or jsconfig) whose `paths` aliases the plugin follows when it resolves an import. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no tsconfig. See [Resolving imports](#resolving-imports) |

## Resolving imports

The plugin can only check an import once it knows which file the import points
at. `withModularity` sets that up itself: it resolves imports with
[`eslint-import-resolver-typescript`](https://github.com/import-js/eslint-import-resolver-typescript).
So an import written through an alias (`@/billing/billing.ts`, or a package.json
`imports` alias that starts with `#`) and a relative import written without its
extension (`../billing/billing`) are checked like any other. The plugin
could not resolve either kind before, and you write no resolver settings of
your own. See [Import paths](/guide/import-paths) for the two kinds of alias.

- **Which tsconfig.** `tsconfigPath` decides which file's `paths` aliases the
  plugin follows. The preset's `tsconfigRootDir` does not: it belongs to the
  type-aware rules. With no `tsconfigPath`, the plugin uses
  `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no
  tsconfig.
- **No tsconfig at `rootDir`.** With neither file there, imports resolve without
  a tsconfig. That covers everything except `paths` aliases, so a project whose
  aliases live in another file names it:
  `withModularity({ rootDir, tsconfigPath: 'tsconfig.paths.json' })`.
- **Errors.** A `tsconfigPath` that names no file is an error when the config is
  built. `tsconfigPath` names one file, so a folder or a glob pattern is an
  error too. A tsconfig the resolver cannot load is also an error: one cut off
  mid-file, or one whose `extends` file is missing.
- **`.vue` files.** An import of a `.vue` file is checked only when its
  extension is written (`@/components/card/card.vue`). To check imports that
  leave it off, add a block after the factory that sets the resolver's
  `extensions`. Give the full list, because it replaces the resolver's own:
  `['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue']`.
  [Architectural boundaries](/guide/boundaries#resolving-imports) shows the
  block.
- **`Resolve error: unable to load resolver "typescript"`.** The plugin loads
  the resolver by name, and your package manager did not put it where the plugin
  looks. Install it in your project at major version 4, the one this package
  uses: `npm install -D eslint-import-resolver-typescript@4`.
>>>>>>> replace
```

`site/guide/workspace.md` changes only where RES-5c changes what it says: the `tsconfigPath` row and the resolver note (DOC-2).

```md edit path=site/guide/workspace.md
<<<<<<< find
| `tsconfigPath` | path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to their source, for boundaries classification. A relative path resolves under `rootDir`; an absolute path is used as-is. Default `<rootDir>/tsconfig.json` |
=======
| `tsconfigPath` | path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to their source, for boundaries classification. A relative path resolves under `rootDir`; an absolute path is used as-is. It has to name one file, not a folder or a glob pattern; a path that names no file, or a tsconfig that cannot be loaded, is an error when the config is built. Default `<rootDir>/tsconfig.json`, or `<rootDir>/jsconfig.json` when there is no tsconfig; with neither, imports resolve without a tsconfig |
>>>>>>> replace
<<<<<<< find
> target and the rule silently won't fire. `withWorkspace` points
> `import/resolver` at `<rootDir>/tsconfig.json` by default, so resolution
> succeeds only if that tsconfig's `paths` (or a workspace tool it defers to,
=======
> target and the rule silently won't fire. `withWorkspace` points
> `import/resolver` at `<rootDir>/tsconfig.json` by default, or at
> `<rootDir>/jsconfig.json` when there is no tsconfig, so resolution
> succeeds only if that file's `paths` (or a workspace tool it defers to,
>>>>>>> replace
<<<<<<< find
> folder), pass `tsconfigPath` to point the resolver at it instead. A relative
> intra-package import needs no such mapping — plain Node/TS module resolution
> already lands inside the same package.
=======
> folder), pass `tsconfigPath` to point the resolver at it instead. It has to
> name one file, not a folder or a glob pattern, and a named file that is
> missing, or a tsconfig that cannot be loaded, is an error when the config is
> built. A relative intra-package import needs no such mapping — plain Node/TS
> module resolution already lands inside the same package.
>>>>>>> replace
```

- [ ] **Step 3: See the check pass**

```sh
grep -q 'tsconfigPath' site/guide/boundaries.md && grep -q 'tsconfigPath' site/guide/modularity.md && grep -q 'jsconfig.json' site/guide/workspace.md && node_modules/.bin/cspell --no-progress site/guide/boundaries.md site/guide/modularity.md site/guide/workspace.md
```

Expected: PASS: the three `grep`s match and cspell reports `Issues found: 0 in 0 files`.

- [ ] **Step 4: Format, check and commit**

```sh
yak stack format && yak stack check
```

Expected: nothing to format, and no problem reported in the changed files.

```sh
git add site/guide && git commit -m "docs: explain how boundary checks resolve imports"
```

Expected: one commit, and the commit hooks pass. The docs site build itself runs in CI, where its dependencies are installed (Task 4).

### Task 4: The pull request and the release order

**Implements:** REL-1 to REL-4, REL-6, REL-7

**Check:** Once the branch is pushed and its pull request is open, the owner checks four things. One: every commit on the branch that changes `src/` starts with `fix:`, none is a `feat:` or carries a breaking-change marker, and the merge is a squash whose title is a `fix:`, not a merge commit (REL-7). Two: the pull request description says everything in the list below. Three: every job in `.github/workflows/ci.yml` passes on the branch, the docs site build and the commit message check included. Four: this pull request, and then the release pull request release-please opens for it, both merge before the branch `feat/go-public-npm` does.

What the pull request description says (REL-2, TST-3):

- `withArchitecture` and `withModularity` have a new option, `tsconfigPath`, with the same meaning as `withWorkspace`'s. A patch release's changelog lists no new options, so it is named here.
- Lint may now report `boundaries/dependencies` errors on imports the plugin could not resolve before: aliased imports, and relative imports written without an extension. These are real violations.
- A config may now throw while it is built: when `tsconfigPath` names no file, names a folder or is a glob pattern, or when the tsconfig cannot be loaded.
- What to do with a hand-written `import/resolver` block: if it named a tsconfig other than the default, pass that path as `tsconfigPath`; then delete from it the `project` and `alwaysTryTypes` keys the factory now sets, and the block itself if nothing is left.
- The command of Task 1's Step 2 and the failing output it gave on the branch, before any file under `src/` changed.
- An opening line saying the pull request is merged as a squash with a `fix:` title, and why: the branch holds a commit that added an error and one that removed it, and a merge commit would put both in the changelog (REL-7).
- That for a project whose tsconfig's path has `*`, `?`, `(`, `[` or `{`, or a backslash in a folder's name on Linux and macOS, the boundaries check now follows the tsconfig from any working directory, `withWorkspace` included; that the presets' own import rules are not changed by this; that a hand-written `project` in such a project has to go, with the error it gives until then, and the fix for one tsconfig and for several; the limit for a folder with a literal `*` in its name; and that `tsconfigPath` is written with forward slashes (REL-6).
- The command and failing output of the glob-named folder test, seen before the fix (TST-12, as TST-3 has it).
- `Closes #11`.

### Task 5: The spec amendment's changes

**Implements:** RES-9, RES-10, TST-12, TST-13, DOC-5

**Check:** The owner reads, at validation, the changes this task stands for. They were built after Tasks 1 to 3, once the spec's amendment "2026-12-09: The block names its tsconfig under a key the resolver does not read as a pattern" was approved, as changes to the files those tasks wrote, each listed on the work item as an amendment of this plan with its reason. RES-10 came first: the check that commit 92b6885 added and its test were removed. Then the glob-named folder test (TST-12) was written and seen to fail because no boundaries error was reported; its output goes in the pull request description (Task 4). Then RES-9 was built, with the tests TST-13 names, and the guide pages were updated for DOC-5. This task has no code of its own in this plan.

