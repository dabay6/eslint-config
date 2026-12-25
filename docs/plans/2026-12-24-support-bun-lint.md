# Support running this config with bun lint: implementation plan

<!-- cspell:words sqlte tset bunfig bunx dlopen unlinted -->

**Goal:** A consumer can lint with `bun lint` instead of `eslint` and keep the same config, and this repository's CI fails when the two disagree.

**Architecture:** `withBase` lists built-in module names in `import-x/core-modules`, but only where the import resolvers get them wrong, so a config on Node without the new `bun: true` option is unchanged. `withTailwind` registers its plugin directly, because Bun loads a different build of it by path. `npm run check:bun-lint` runs both linters over 13 sample projects and compares their findings and fixes; a CI job runs it on Linux and Windows, and a guide page says how to switch.

**Spec:** docs/specs/2026-12-24-support-bun-lint-design.md

**Implements:** MOD-1 to MOD-4, SAMPLE-1 to SAMPLE-7, SAMPLE-5a, CHECK-1 to CHECK-8, DIFF-1 to DIFF-3, DIFF-1a, VER-1 to VER-3, VER-1a, GUIDE-1 to GUIDE-4, GUIDE-3a, GUIDE-3b, GUIDE-3c, PROOF-1 to PROOF-3

## Global constraints

- Bun is pinned at exactly `1.5.0` in `devDependencies`, and the guide names the same version.
- A consumer that keeps running ESLint on Node, without `bun: true`, gets no new config block and no changed rule.
- The check changes no file that git tracks; its copies go under `.bun-lint/`, which git ignores, and are removed when it ends.
- Nothing committed names the monorepo of PROOF-1 or quotes its code.
- No rule is turned off, for any consumer, to make the linters agree.

## Decisions

Each is the session's call, made while building a prototype of this exact code.

- **`withTailwind` needed a fix, by DIFF-1's first step.** Under Bun every rule of the Tailwind plugin but a few failed as unknown. The plugin's recommended config loads the plugin as `../index`, which Node resolves to `index.js` and Bun to `index.mjs`, an alpha of version 4 inside the same package. The factory now puts the imported plugin in its place. On Node it is the same object as before.
- **Names, not a resolver.** On Bun the list is what Bun's own `node:module` reports, less Bun's modules and the packages `undici` and `ws`, plus the four names that exist only with the `node:` prefix. A test compares it with Node's list.
- **`import-x/core-modules` is set in a block of its own,** `dabay6/builtin-modules`, left out when there is nothing to list, so nothing changes on Node by default.
- **MOD-4's example uses the rule's `ignore` option** and repeats `^#`, because a consumer's own `import-x/core-modules` would replace this package's list.
- **The samples lie over existing fixtures** (`arch-app`, `mod-pkg`, `workspace`, `ink-app`, `preact-app`) where one exists. A set adds only its config and what its coverage needs.
- **A sample's config is stored as `sample.config.mjs`,** and gets its real name, `eslint.config.mjs`, only in the check's copies. Under the real name ESLint would load it for any fixture file linted by its path, as an editor does, and stop with an error.
- **The copies are inside the repository,** because the sample configs import `@dabay6/eslint-config`, which resolves to this package only from inside it.
- **`__tests__/biome-clash-loop.ts` is not reused.** It fixes in rounds and lints in memory; this check needs separate processes and one round.
- **A skipped rule is recognized by Bun's exit code 2** (CHECK-4), not by the text of its message.
- **No known-differences list is built** (CHECK-6). None was found in the samples or on the monorepo, and the spec asks for one only then. The guide says there are none. For the same reason DIFF-1a's `bunfig.toml` step and DIFF-2 have nothing to apply to.
- **No list of uncovered plugins is built** (SAMPLE-4), because the samples cover every one.
- **The check's files are `.mjs`,** as every other script in `scripts/` is.
- **The check is a script, not a Vitest test,** since it needs a built `dist`. Its comparing and coverage parts are tested in memory.

## Review focus

- **A linter that stops, or lints nothing, looks like agreement.** An exit code above 1 and a file that didn't parse both throw, and a set with too few findings fails. Pinned by the `gapsOf` tests; the exit code by "a rule Bun skips is named, and --fix keeps its comments".
- **The same finding twice from one linter and once from the other.** Pinned by "counts repeated findings".
- **A Node-only consumer is no longer told about `bun:test`.** Pinned for five factories by "accepts the modules of Bun only with `bun: true`".
- **Windows.** Paths are compared with forward slashes, and the Bun program is `bun.exe` on every system. The prototype ran on Linux only, so this pull request's CI is the first Windows run. If it can't be made to pass there, DIFF-3 applies: the owner decides.
- **Bun lists new modules of its own in a later version.** Pinned by "are every module of Bun itself with `bun: true`".

### Task 1: Accept built-in modules on Bun, and the `bun` option

**Implements:** MOD-1 to MOD-4, SAMPLE-6, VER-1

**Test:** `npx vitest run __tests__/builtin-modules.test.ts`

**Files:**
- Create: `src/builtin-modules.ts`, `scripts/bun-lint/linters.mjs`, `__tests__/builtin-modules.test.ts`
- Create: `__tests__/fixtures/bun-lint/typescript/tsconfig.json`, `__tests__/fixtures/bun-lint/typescript/src/comments.ts`
- Modify: `src/base.ts`, `src/typescript.ts`, `src/types/with-base-options.type.ts`, `package.json`, `package-lock.json`, and `.cspell/dabay6.txt`, for a word an edited file already uses

**Interfaces:**
- Consumes: `builtinModules` from `node:module`; the `bun` package's program.
- Produces: `listedModules(bun, onBun?)` and `BUN_MODULES` in `src/builtin-modules.ts`; the option `bun?: boolean` on `WithBaseOptions`, which `withTypescript`, `withReact`, `withPreact`, `withInk` and `withVue` pass on; `BUN`, `run(program, args, cwd, env?)`, `lint(linter, root, fix?)` and `textsOf(root)` in `scripts/bun-lint/linters.mjs`, for tasks 3 and 4.

- [ ] **Step 1: Write the failing test and the two sample files it lints**

```ts path=__tests__/builtin-modules.test.ts
// cspell:ignore sqlte tset
import { ESLint } from 'eslint';
import { execFileSync } from 'node:child_process';
import { builtinModules, isBuiltin } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';
import { BUN_MODULES, listedModules } from '@/builtin-modules.ts';
import { withPreact } from '@/preact.ts';
import { withReact } from '@/react.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';
import { BUN } from '#scripts/bun-lint/linters.mjs';

/** The modules Node 22 has only with the `node:` prefix, which its `builtinModules` leaves out. */
const PREFIX_ONLY = ['node:sea', 'node:sqlite', 'node:test', 'node:test/reporters'];

const ROOT = fileURLToPath(new URL('./fixtures/bun-lint/typescript', import.meta.url));
const OPTIONS = { tsconfigRootDir: ROOT };

/** Evaluate `code`, a module, with Bun, and return what it printed as JSON. */
const onBun = (code: string) => {
  return JSON.parse(execFileSync(BUN, ['--eval', code], { encoding: 'utf8' })) as string[];
};

/** The modules `import-x/no-unresolved` reports, of `names`, when ESLint runs on Node with `config`. */
const unresolved = async (config: unknown, file: string, names: string[]) => {
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfig: config as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const code = names.map((name) => { return `import '${name}';\n` }).join('');
  const [result] = await eslint.lintText(code, { filePath: path.join(ROOT, file) });

  return result.messages
    .filter((message) => { return message.ruleId === 'import-x/no-unresolved' })
    .map((message) => { return names[message.line - 1] });
};

describe('the module names listed for import-x', () => {
  test('are none on Node, where the resolvers ask Node itself (MOD-1)', () => {
    expect(listedModules(false, false)).toEqual([]);
    expect(withBase().some((block) => { return block.name === 'dabay6/builtin-modules' })).toBe(false);
  });

  test('are every built-in module of Node when the linter runs on Bun (MOD-1)', () => {
    const file = pathToFileURL(fileURLToPath(new URL('../src/builtin-modules.ts', import.meta.url))).href;
    const listed = onBun(
      `import { listedModules } from '${file}'; console.log(JSON.stringify(listedModules(false)));`
    );
    const prefixed = builtinModules
      .filter((name) => { return !name.startsWith('node:') })
      .map((name) => { return `node:${name}` });
    const missing = [...builtinModules, ...prefixed, ...PREFIX_ONLY].filter((name) => {
      return !listed.includes(name);
    });

    expect(PREFIX_ONLY.every((name) => { return isBuiltin(name) })).toBe(true);
    expect(missing).toEqual([]);
    expect(listed).not.toContain('ws');
    expect(listed).not.toContain('bun:test');
  });

  test('are every module of Bun itself with `bun: true` (MOD-2)', () => {
    const own = onBun(
      `import { builtinModules } from 'node:module';
      console.log(JSON.stringify(builtinModules.filter((name) => /^bun(:|$)/.test(name))));`
    );

    expect(listedModules(true, false)).toEqual(BUN_MODULES);
    expect([...BUN_MODULES].sort()).toEqual(own.sort());
  });
});

describe('import-x/no-unresolved under ESLint on Node', () => {
  const factories = [
    { factory: withBase, file: 'src/a.js', name: 'withBase' },
    { factory: withTypescript, file: 'src/comments.ts', name: 'withTypescript' },
    { factory: withReact, file: 'src/comments.ts', name: 'withReact' },
    { factory: withPreact, file: 'src/comments.ts', name: 'withPreact' },
    { factory: withVue, file: 'src/comments.ts', name: 'withVue' },
  ];

  test.each(factories)('$name accepts the modules of Bun only with `bun: true` (MOD-2)', async ({ factory, file }) => {
    expect(await unresolved(factory(OPTIONS), file, BUN_MODULES)).toEqual(BUN_MODULES);
    expect(await unresolved(factory({ ...OPTIONS, bun: true }), file, BUN_MODULES)).toEqual([]);
  });

  test.each(factories)('$name still reports a misspelled module (MOD-3)', async ({ factory, file }) => {
    const misspelled = ['node:sqlte', 'bun:tset'];

    expect(await unresolved(factory(OPTIONS), file, misspelled)).toEqual(misspelled);
    expect(await unresolved(factory({ ...OPTIONS, bun: true }), file, misspelled)).toEqual(misspelled);
  });

  test('accepts one more name the way the guide shows, and loses none (MOD-4)', async () => {
    const config = withTypescript({
      ...OPTIONS,
      bun: true,
      overrides: { 'import-x/no-unresolved': ['error', { ignore: ['^#', '^node:newer$'] }] },
    });
    const names = ['node:newer', 'node:sqlite', 'bun:test', '#internal', 'node:sqlte'];

    expect(await unresolved(config, 'src/comments.ts', names)).toEqual(['node:sqlte']);
  });
});
```

```json path=__tests__/fixtures/bun-lint/typescript/tsconfig.json
{
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "target": "ES2022",
    "types": []
  },
  "include": ["src"]
}
```

```ts path=__tests__/fixtures/bun-lint/typescript/src/comments.ts
/** A debugger statement the comment hides. */
export const hidden = () => {
  // eslint-disable-next-line no-debugger -- the comment hides this finding
  debugger;
};

/** Nothing here for the comment to hide. */
export const nothing = () => {
  // eslint-disable-next-line no-debugger -- this comment hides nothing
  return 1;
};

/** A promise nobody waits for, hidden from a type-aware rule. */
export const floating = () => {
  // eslint-disable-next-line @typescript-eslint/no-floating-promises -- the comment hides this finding
  Promise.resolve(1);
};
```

Run: `npx vitest run __tests__/builtin-modules.test.ts`
Expected: FAIL, `src/builtin-modules.ts` can't be found.

- [ ] **Step 2: Add Bun and the module that runs the two linters**

```json edit path=package.json
<<<<<<< find
    "@typescript-eslint/utils": "8.62.1",
=======
    "@typescript-eslint/utils": "8.62.1",
    "bun": "1.5.0",
>>>>>>> replace
```

```json edit path=package-lock.json
<<<<<<< find
        "@typescript-eslint/utils": "8.62.1",
        "commitlint-plugin-cspell": "0.9.3",
=======
        "@typescript-eslint/utils": "8.62.1",
        "bun": "1.5.0",
        "commitlint-plugin-cspell": "0.9.3",
>>>>>>> replace
<<<<<<< find
    },
    "node_modules/@oxc-project/types": {
=======
    },
    "node_modules/@oven/bun-darwin-aarch64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-darwin-aarch64/-/bun-darwin-aarch64-1.5.0.tgz",
      "integrity": "sha512-4TxAYZCfVYcbjWLSCJQHnSHy6MO+XcVeyntguKYiUZfuYsQAVb3M0urLb4e6GkUosL6r3hfbZUwvjKTiG3uNNQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ]
    },
    "node_modules/@oven/bun-darwin-x64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-darwin-x64/-/bun-darwin-x64-1.5.0.tgz",
      "integrity": "sha512-89GflEv5byPV6J6z+Zxu0l6HOxoNp69bY1gDezNp9Cxjb1Oy+ZHf8+9XrOfEdPxgAItKGsQBzaJTGtHdFYEJRg==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ]
    },
    "node_modules/@oven/bun-freebsd-aarch64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-freebsd-aarch64/-/bun-freebsd-aarch64-1.5.0.tgz",
      "integrity": "sha512-ic5i+b1s1pyokBEPNf1YhywJVpRI+guyG1RB38dSNug7qYiOrkoBqu8BUPtKSy87kRr5r3/3450e5gStkO9+MQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "freebsd"
      ]
    },
    "node_modules/@oven/bun-freebsd-x64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-freebsd-x64/-/bun-freebsd-x64-1.5.0.tgz",
      "integrity": "sha512-DsjsiTu4jz3x/34+p95PE/KvK9+QA92aCna0ojzSzhFAudkFT1gGkUyAiL/WuZqLwOnT/CEZq3YHd18w01g0Mw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "freebsd"
      ]
    },
    "node_modules/@oven/bun-linux-aarch64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-linux-aarch64/-/bun-linux-aarch64-1.5.0.tgz",
      "integrity": "sha512-2wuCl4uzDRyEcce91YcO/znzgCJPHNQ4tWp8tA24hreFW0jVlOwochNZ4ikPQ7rLFuh13ZpnWj766m3JcrVYhQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@oven/bun-linux-aarch64-android": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-linux-aarch64-android/-/bun-linux-aarch64-android-1.5.0.tgz",
      "integrity": "sha512-tnhkoNPprz7dD40k/1fr9r1Q0M22TxVM6dAveeiGUjN+BSPCAWz3rIpgxjKTdR2LOWWOfo7lght/jlIsj8THYg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ]
    },
    "node_modules/@oven/bun-linux-aarch64-musl": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-linux-aarch64-musl/-/bun-linux-aarch64-musl-1.5.0.tgz",
      "integrity": "sha512-uHMFw7IYa4SdOzGx2VOspHzhfnokhjDzijTBIXmLDLMlhruztINa8fPrglLXcO+NW72EczF1u/Uh6mFKs+tizQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@oven/bun-linux-x64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-linux-x64/-/bun-linux-x64-1.5.0.tgz",
      "integrity": "sha512-D42dKQKqEJGGJ7ECSHkF8BV2M/nTP6ZJPr1p1ph3LHo79R4WPicLRDewd9O7yLRnExExNmr033YebWE8INHAPg==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@oven/bun-linux-x64-android": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-linux-x64-android/-/bun-linux-x64-android-1.5.0.tgz",
      "integrity": "sha512-VY/6IIbeheSF+aGDB+8w/MOpnftmtOfKUKQUBmB87U6hK1YG5Cl9YGuAQIvEJlKy2i05rG8B8b3vDrfaf7Txiw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ]
    },
    "node_modules/@oven/bun-linux-x64-musl": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-linux-x64-musl/-/bun-linux-x64-musl-1.5.0.tgz",
      "integrity": "sha512-GMoAjsyAqgmE/8oOvyzs836TnfCbdzm3lH1ydY8W3SfttCw8WyfgrN/NSGep9umWH9wNYsjxHNv/IBXpDgTarA==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@oven/bun-windows-aarch64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-windows-aarch64/-/bun-windows-aarch64-1.5.0.tgz",
      "integrity": "sha512-ggpDqzEelHMQ3oEQXE+oRcOozstKZdDe9UJVZMsvCzZSIVQXSHAfv36xOZfIk9tj2y2nm0wBaiJfCQxgInEQeg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/@oven/bun-windows-x64": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/@oven/bun-windows-x64/-/bun-windows-x64-1.5.0.tgz",
      "integrity": "sha512-9iCXtcNoh0fpbjttB6ee1m2nAJ2RNQSWbL4gW9DYW5NQfn61Twx/y3E3Ht5vlyD5eN3DKd5DaNJjkhy/IZ3+Fg==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/@oxc-project/types": {
>>>>>>> replace
<<<<<<< find
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/bundle-require": {
=======
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/bun": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/bun/-/bun-1.5.0.tgz",
      "integrity": "sha512-fnjFwrqqG0tBFZJQAXa1ePCglq28xIWD/3dSw6yQgvmPhdlV5SCGUza6visx92X6PYy+4wiGOtRBlIwYjx3aGQ==",
      "cpu": [
        "arm64",
        "x64"
      ],
      "dev": true,
      "hasInstallScript": true,
      "license": "MIT",
      "os": [
        "darwin",
        "linux",
        "android",
        "freebsd",
        "win32"
      ],
      "bin": {
        "bun": "bin/bun.exe",
        "bunx": "bin/bunx.exe"
      },
      "optionalDependencies": {
        "@oven/bun-darwin-aarch64": "1.5.0",
        "@oven/bun-darwin-x64": "1.5.0",
        "@oven/bun-freebsd-aarch64": "1.5.0",
        "@oven/bun-freebsd-x64": "1.5.0",
        "@oven/bun-linux-aarch64": "1.5.0",
        "@oven/bun-linux-aarch64-android": "1.5.0",
        "@oven/bun-linux-aarch64-musl": "1.5.0",
        "@oven/bun-linux-x64": "1.5.0",
        "@oven/bun-linux-x64-android": "1.5.0",
        "@oven/bun-linux-x64-musl": "1.5.0",
        "@oven/bun-windows-aarch64": "1.5.0",
        "@oven/bun-windows-x64": "1.5.0"
      }
    },
    "node_modules/bundle-require": {
>>>>>>> replace
```

```js path=scripts/bun-lint/linters.mjs
/** Runs `bun lint` and ESLint on a folder, each as a consumer would, from the versions this repository installs. */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

/** Finds installed packages, which a module can't do with `import` alone. */
const require = createRequire(import.meta.url);

/** The Bun program the `bun` package installs. It has this name on every system. */
export const BUN = path.join(path.dirname(require.resolve('bun/package.json')), 'bin', 'bun.exe');

/** ESLint's command, run with Node. */
const ESLINT = path.join(path.dirname(require.resolve('eslint/package.json')), 'bin', 'eslint.js');

/** The most output kept from a linter, in bytes. */
const MAX_OUTPUT = 64 * 1024 * 1024;

/** How each linter starts. `--no-script` keeps `bun lint` from running this repository's own `lint` script. */
const COMMANDS = {
  bun: { args: ['lint', '--no-script'], program: BUN },
  eslint: { args: [ESLINT], program: process.execPath },
};

/**
 * Runs a program to its end.
 *
 * @param program - The program's path.
 * @param args - Its arguments.
 * @param cwd - The folder it runs in.
 * @param env - Its environment variables, this process's own by default.
 * @returns {Promise<{ code: number, stderr: string, stdout: string }>} Its exit code and what it printed.
 */
export const run = (program, args, cwd, env = process.env) => {
  return new Promise((resolve, reject) => {
    execFile(program, args, { cwd, encoding: 'utf8', env, maxBuffer: MAX_OUTPUT }, (error, stdout, stderr) => {
      if (error != null && typeof error.code !== 'number') {
        reject(error);

        return;
      }

      resolve({ code: error?.code ?? 0, stderr, stdout });
    });
  });
};

/**
 * Lints every file under `root`.
 *
 * Exit code 1 means findings. Anything above it means the linter stopped, or, from Bun, that it
 * skipped a rule or a file (CHECK-4), so it throws, as it does for a file that didn't parse.
 *
 * @param linter - `bun` or `eslint`.
 * @param root - The folder to lint, which holds the ESLint config.
 * @param fix - Whether to write fixes.
 * @returns The linter's JSON report.
 * @throws {Error} When the linter could not lint everything.
 */
export const lint = async (linter, root, fix = false) => {
  const { args, program } = COMMANDS[linter];
  const result = await run(program, [...args, '-f', 'json', ...(fix ? ['--fix'] : []), '.'], root);

  if (result.code > 1) {
    throw new Error(`${linter} could not lint everything (exit ${result.code}):\n${result.stderr || result.stdout}`);
  }

  const report = JSON.parse(result.stdout);
  const broken = report.find((file) => {
    return file.messages.some((message) => {
      return message.fatal === true;
    });
  });

  if (broken !== undefined) {
    throw new Error(`${linter} could not parse ${broken.filePath}`);
  }

  return report;
};

/**
 * Every file under `root` with its text.
 *
 * @param root - The folder to read.
 * @returns Each file's text by its path from `root`, with forward slashes.
 */
export const textsOf = (root) => {
  return Object.fromEntries(
    fs
      .readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => {
        return entry.isFile();
      })
      .map((entry) => {
        const file = path.join(entry.parentPath, entry.name);

        return [path.relative(root, file).split(path.sep).join('/'), fs.readFileSync(file, 'utf8')];
      })
  );
};
```

Run: `npm ci`
Expected: it installs without an error, and `node_modules/bun/bin/bun.exe --version` prints `1.5.0`.

- [ ] **Step 3: List the modules**

```ts path=src/builtin-modules.ts
import { builtinModules } from 'node:module';

/** Bun's own modules, which `import-x/no-unresolved` reports when the linter runs on Node. */
export const BUN_MODULES = ['bun', 'bun:ffi', 'bun:jsc', 'bun:sqlite', 'bun:test'];

/** Names Bun lists among its built-in modules that Node doesn't have: its own, and two packages it carries. */
const NOT_IN_NODE = new Set([...BUN_MODULES, 'undici', 'ws']);

/** Node's modules that exist only with the `node:` prefix, which Node 22 leaves out of `builtinModules`. */
const PREFIX_ONLY_MODULES = ['node:sea', 'node:sqlite', 'node:test', 'node:test/reporters'];

/** Every name of Node's built-in modules that the running program lists, with and without the `node:` prefix. */
const nodeModules = (): string[] => {
  const names = builtinModules.filter((name) => {
    return !NOT_IN_NODE.has(name) && !name.startsWith('node:');
  });

  return [
    ...names,
    ...names.map((name) => {
      return `node:${name}`;
    }),
    ...PREFIX_ONLY_MODULES,
  ];
};

/**
 * The module names `import-x/core-modules` has to list so `import-x/no-unresolved` accepts them.
 *
 * On Node the import resolvers ask Node itself, so only Bun's modules can need listing. On Bun the
 * TypeScript resolver goes by a fixed list that lacks some of Node's modules, such as `node:sqlite`.
 *
 * @param bun - Whether the project uses Bun's own modules.
 * @param onBun - Whether the linter runs on Bun.
 * @returns The names to list, none when the resolvers already accept everything they should.
 */
export const listedModules = (bun: boolean, onBun = process.versions.bun != null): string[] => {
  return [...(onBun ? nodeModules() : []), ...(bun ? BUN_MODULES : [])];
};
```

```text edit path=.cspell/dabay6.txt
<<<<<<< find
xlink
=======
xlink
unlinted
>>>>>>> replace
```

```ts edit path=src/base.ts
<<<<<<< find
import { biomeCompat } from './biome-compat.ts';
=======
import { biomeCompat } from './biome-compat.ts';
import { listedModules } from './builtin-modules.ts';
>>>>>>> replace
<<<<<<< find
export const withBase = ({
=======
export const withBase = ({
  bun = false,
>>>>>>> replace
<<<<<<< find
  const aliasMap = resolveAliasMap(tsconfigRootDir);
=======
  const aliasMap = resolveAliasMap(tsconfigRootDir);
  const coreModules = listedModules(bun);
>>>>>>> replace
<<<<<<< find
    },
    // Import-shape rules, scoped so build scripts and root-level config files are
=======
    },
    // Built-in modules the import resolvers would report as unresolved; nothing on Node without `bun: true`.
    ...(coreModules.length > 0
      ? [{ name: 'dabay6/builtin-modules', settings: { 'import-x/core-modules': coreModules } }]
      : []),
    // Import-shape rules, scoped so build scripts and root-level config files are
>>>>>>> replace
```

```ts edit path=src/typescript.ts
<<<<<<< find
export const withTypescript = ({
=======
export const withTypescript = ({
  bun,
>>>>>>> replace
<<<<<<< find
    ...withBase({
=======
    ...withBase({
      bun,
>>>>>>> replace
```

```ts edit path=src/types/with-base-options.type.ts
<<<<<<< find
export type WithBaseOptions = {
=======
export type WithBaseOptions = {
  /**
   * Set to `true` in a project that runs on Bun, so `import-x/no-unresolved` accepts `bun` and Bun's
   * `bun:*` modules when ESLint runs on Node, as it usually does in an editor. Under `bun lint` they are
   * accepted either way. Default `false`, so a project that runs on Node is told about such an import.
   */
  bun?: boolean;
>>>>>>> replace
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run __tests__/builtin-modules.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

Run: `git add -A && git commit -m "feat: accept built-in modules under bun lint, and add the bun option"`
Expected: one commit.

### Task 2: Make `withTailwind` work on Bun

**Implements:** DIFF-1, DIFF-1a, DIFF-2, DIFF-3

**Test:** `npx vitest run __tests__/tailwind.test.ts`

**Files:**
- Modify: `src/tailwind.ts`, `__tests__/tailwind.test.ts`

**Interfaces:**
- Consumes: `eslint-plugin-tailwindcss`'s default export and its `flat/recommended` config.
- Produces: `withTailwind()`, unchanged for callers.

- [ ] **Step 1: Write the failing test**

```ts edit path=__tests__/tailwind.test.ts
<<<<<<< find
import { describe, expect, test } from 'vitest';
=======
import plugin from 'eslint-plugin-tailwindcss';
import { describe, expect, test } from 'vitest';
>>>>>>> replace
<<<<<<< find
  });
=======
  });
  test('registers the plugin itself, not the copy its own config loads by path', () => {
    const blocks = withTailwind().filter((block) => {
      return block.plugins !== undefined;
    });

    expect(blocks).toHaveLength(1);
    expect(Object.getOwnPropertyDescriptor(blocks[0].plugins, 'tailwindcss')?.value).toBe(plugin);
  });
>>>>>>> replace
```

Run: `npx vitest run __tests__/tailwind.test.ts`
Expected: FAIL, the registered plugin is not the imported one.

- [ ] **Step 2: Register the plugin itself**

```ts edit path=src/tailwind.ts
<<<<<<< find
import tseslint, { type ConfigArray } from 'typescript-eslint';
=======
import tseslint, { type ConfigArray } from 'typescript-eslint';

/**
 * The plugin's recommended config with the plugin itself put in by hand. The config loads it as
 * `../index`, which Bun resolves to `index.mjs`, an alpha of the next major version that the package
 * also carries and that lacks most of these rules.
 */
const recommended = [pluginTailwind.configs['flat/recommended']].flat().map((block) => {
  return block.plugins == null ? block : { ...block, plugins: { tailwindcss: pluginTailwind } };
});
>>>>>>> replace
<<<<<<< find
  return tseslint.config(pluginTailwind.configs['flat/recommended'], {
=======
  return tseslint.config(recommended, {
>>>>>>> replace
```

- [ ] **Step 3: Run the test**

Run: `npx vitest run __tests__/tailwind.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

Run: `git add -A && git commit -m "fix: load the same Tailwind plugin on Bun as on Node"`
Expected: one commit.

### Task 3: The check that both linters agree

**Implements:** SAMPLE-1 to SAMPLE-5, SAMPLE-5a, SAMPLE-7, CHECK-1 to CHECK-7, GUIDE-3, GUIDE-3c

**Test:** `npx vitest run __tests__/bun-lint-compare.test.ts __tests__/bun-lint-behavior.test.ts && npm run build && npm run check:bun-lint`

**Files:**
- Create: `scripts/check-bun-lint.mjs`, `scripts/bun-lint/sample-sets.mjs`, `scripts/bun-lint/compare.mjs`, `scripts/bun-lint/coverage.mjs`
- Create: `__tests__/bun-lint-compare.test.ts`, `__tests__/bun-lint-behavior.test.ts`, and the sample sets under `__tests__/fixtures/bun-lint/`
- Modify: `package.json`, `.gitignore`

**Interfaces:**
- Consumes: `BUN`, `run`, `lint` and `textsOf` from task 1; the built package; the fixture projects `arch-app`, `mod-pkg`, `workspace`, `ink-app` and `preact-app`.
- Produces: the npm script `check:bun-lint`, for task 4's CI job; `findingsOf`, `onlyIn` and `differencesOf` in `compare.mjs`, which task 5 uses on the monorepo; `gapsOf` and `pluginOf` in `coverage.mjs`; `SAMPLE_SETS`.

- [ ] **Step 1: Write the failing tests**

```ts path=__tests__/bun-lint-compare.test.ts
import path from 'node:path';
import { describe, expect, test } from 'vitest';

import { differencesOf, findingsOf, onlyIn } from '#scripts/bun-lint/compare.mjs';
import { gapsOf, pluginOf } from '#scripts/bun-lint/coverage.mjs';

const ROOT = path.resolve('sample');

/** One linter's outcome, with nothing found and nothing fixed unless given. */
const outcome = (findings: string[] = [], fixed: Record<string, string> = {}) => {
  return { findings, fixed };
};

describe('findingsOf', () => {
  test('gives file, position, rule and severity, and leaves the wording out (CHECK-2)', () => {
    const results = [
      {
        filePath: path.join(ROOT, 'src', 'a.ts'),
        messages: [
          { column: 3, line: 2, message: 'worded one way', ruleId: 'no-debugger', severity: 2 },
          { column: 1, line: 5, message: 'unused comment', ruleId: null, severity: 1 },
        ],
      },
    ];

    expect(findingsOf(results, ROOT)).toEqual([
      'src/a.ts:2:3 no-debugger (error)',
      'src/a.ts:5:1 no rule (warning)',
    ]);
  });
});

describe('onlyIn', () => {
  test('counts repeated findings (CHECK-2)', () => {
    expect(onlyIn(['a', 'a', 'b'], ['a', 'b'])).toEqual(['a']);
    expect(onlyIn(['a'], ['a', 'a'])).toEqual([]);
  });
});

describe('differencesOf', () => {
  test('is empty when findings and fixed files are the same', () => {
    expect(differencesOf(outcome(['x'], { 'a.ts': '1\n' }), outcome(['x'], { 'a.ts': '1\n' }))).toEqual([]);
  });

  test('says which linter reported what the other did not (CHECK-5)', () => {
    expect(differencesOf(outcome(['x']), outcome(['y']))).toEqual(['only bun lint reports x', 'only ESLint reports y']);
  });

  test('shows the first line where the fixed files part (CHECK-3, CHECK-5)', () => {
    const [difference] = differencesOf(outcome([], { 'a.ts': 'one\ntwo\n' }), outcome([], { 'a.ts': 'one\n2\n' }));

    expect(difference).toContain('--fix leaves a.ts different from line 2');
    expect(difference).toContain('bun lint: two');
    expect(difference).toContain('ESLint:   2');
  });

  test('sees a fixed file one linter shortened', () => {
    const [difference] = differencesOf(outcome([], { 'a.ts': 'one' }), outcome([], { 'a.ts': 'one\ntwo' }));

    expect(difference).toContain('from line 2');
    expect(difference).toContain('bun lint: (end of file)');
  });
});

describe('gapsOf', () => {
  const plain = ['no-debugger', 'unicorn/a'];

  test('names the plugin a rule belongs to', () => {
    expect(pluginOf('no-debugger')).toBe('eslint');
    expect(pluginOf('@typescript-eslint/no-floating-promises')).toBe('@typescript-eslint');
  });

  test('wants a finding from every plugin the config turns on (SAMPLE-4)', () => {
    const set = { cover: 'every-plugin', name: 'base' };

    expect(gapsOf(set, plain, ['no-debugger'], plain)).toEqual(['no finding from the plugin unicorn']);
    expect(gapsOf(set, plain, plain, plain)).toEqual([]);
  });

  test('wants three rules of the factory itself, or all when it adds fewer (SAMPLE-4)', () => {
    const set = { cover: 'own-rules', name: 'zod' };
    const zod = ['zod/a', 'zod/b', 'zod/c', 'zod/d'];

    expect(gapsOf(set, [...plain, ...zod], ['zod/a', 'zod/b'], plain)).toHaveLength(1);
    expect(gapsOf(set, [...plain, ...zod], ['zod/a', 'zod/b', 'zod/c'], plain)).toEqual([]);
    expect(gapsOf(set, [...plain, 'boundaries/a'], ['boundaries/a'], plain)).toEqual([]);
  });

  test('fails a set whose factory seems to add nothing', () => {
    expect(gapsOf({ cover: 'own-rules', name: 'ink' }, plain, plain, plain)).toHaveLength(1);
  });
});
```

```ts path=__tests__/bun-lint-behavior.test.ts
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { BUN, run } from '#scripts/bun-lint/linters.mjs';

/** Inside the repository, so the sample configs find ESLint's packages, and ignored by git. */
const COPIES = fileURLToPath(new URL('../.bun-lint', import.meta.url));

/** A type-aware rule that reads more of a type than Bun gives a JavaScript rule. */
const CONFIG = `import { ESLintUtils } from '@typescript-eslint/utils';
import { parser } from 'typescript-eslint';

const typed = {
  create(context) {
    const services = ESLintUtils.getParserServices(context);

    return {
      VariableDeclarator(node) {
        const type = services.program.getTypeChecker().typeToString(services.getTypeAtLocation(node.id));

        if (type === 'number') context.report({ message: 'a number', node });
      },
    };
  },
  meta: { schema: [], type: 'problem' },
};

export default [
  {
    files: ['**/*.ts'],
    languageOptions: { parser, parserOptions: { project: './tsconfig.json', tsconfigRootDir: import.meta.dirname } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { local: { rules: { typed } } },
    rules: { 'local/typed': 'error', 'no-debugger': 'error' },
  },
];
`;

const NEEDED = '// eslint-disable-next-line local/typed -- hides a finding Bun cannot see';
const UNUSED = '// eslint-disable-next-line no-debugger -- hides nothing';

let root = '';

/** Write a file of the sample project. */
const write = (file: string, text: string) => {
  fs.writeFileSync(path.join(root, file), text);
};

beforeEach(() => {
  fs.mkdirSync(COPIES, { recursive: true });
  root = fs.mkdtempSync(path.join(COPIES, 'behavior-'));
});

afterEach(() => {
  fs.rmSync(root, { force: true, recursive: true });
});

describe('what the guide says Bun itself does (GUIDE-3, GUIDE-3c)', () => {
  test('bun lint runs the lint script of the project once, even when that calls bun lint', async () => {
    write('eslint.config.mjs', 'export default [{ rules: { "no-debugger": "error" } }];\n');
    write('a.js', 'debugger;\n');
    write('package.json', JSON.stringify({ private: true, scripts: { lint: 'echo SCRIPT-RAN && bun lint' } }));

    const env = { ...process.env, PATH: `${path.dirname(BUN)}${path.delimiter}${process.env.PATH ?? ''}` };
    const script = await run(BUN, ['lint'], root, env);
    const direct = await run(BUN, ['lint', '--no-script'], root, env);

    expect(script.stdout.match(/^SCRIPT-RAN/gm)).toHaveLength(1);
    expect(script.stdout).toContain('no-debugger');
    expect(direct.stdout).not.toContain('SCRIPT-RAN');
    expect(direct.stdout).toContain('no-debugger');
  });

  test('a rule Bun skips is named, and --fix keeps its comments', async () => {
    write('eslint.config.mjs', CONFIG);
    write('tsconfig.json', '{ "compilerOptions": { "strict": true, "types": [] }, "include": ["*.ts"] }');
    write('a.ts', `${NEEDED}\nexport const a: number = 1;\n${UNUSED}\nexport const b = 'x';\n`);

    const skipped = await run(BUN, ['lint', '--no-script', '--fix'], root);
    const allowed = await run(BUN, ['lint', '--no-script', '--allow-unsupported'], root);
    const text = fs.readFileSync(path.join(root, 'a.ts'), 'utf8');

    expect(skipped.code).toBe(2);
    expect(skipped.stderr).toContain('local/typed');
    expect(allowed.code).toBe(0);
    expect(text).toContain(NEEDED);
    expect(text).not.toContain(UNUSED);
  });
});
```

Run: `npx vitest run __tests__/bun-lint-compare.test.ts __tests__/bun-lint-behavior.test.ts`
Expected: FAIL, `scripts/bun-lint/compare.mjs` can't be found.

- [ ] **Step 2: Write the sample sets**

```js path=__tests__/fixtures/bun-lint/architecture/sample.config.mjs
import { withArchitecture, withTypescript } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withArchitecture({ rootDir: import.meta.dirname }),
];
```

```js path=__tests__/fixtures/bun-lint/base/sample.config.mjs
import { withBase } from '@dabay6/eslint-config';

export default withBase({ bun: true, tsconfigRootDir: import.meta.dirname });
```

```js path=__tests__/fixtures/bun-lint/base/src/imports.js
// cspell:ignore sqlte
import { file } from 'bun';
import { dlopen } from 'bun:ffi';
import { jscDescribe } from 'bun:jsc';
import { Database } from 'bun:sqlite';
import { expect } from 'bun:test';
import inspector from 'inspector';
import nodeInspector from 'node:inspector';
import inspectorPromises from 'node:inspector/promises';
import repl from 'node:repl';
import sea from 'node:sea';
import { DatabaseSync } from 'node:sqlite';
import misspelled from 'node:sqlte';
import test from 'node:test';
import reporters from 'node:test/reporters';
import traceEvents from 'node:trace_events';

export const loaded = [
  file,
  dlopen,
  jscDescribe,
  Database,
  expect,
  inspector,
  nodeInspector,
  inspectorPromises,
  repl,
  sea,
  DatabaseSync,
  misspelled,
  test,
  reporters,
  traceEvents,
];
```

```js path=__tests__/fixtures/bun-lint/base/src/mistakes.js
import { zebra } from './zoo.js'
import fs from "node:fs";
import { missing } from './zoo.js';
import { nowhere } from './nowhere.js';
import bundled from './dist/bundled.js';

var unused_name = zebra;
const q = new Array(3);

export const animals = { zebra, ant: missing, bear: nowhere };

export function read(name) {
  if (name.indexOf('a') === 0) { return fs.readFileSync(name) }
  debugger;
  const starts = /^foo/.test(name);
  return name.trimLeft().substr(1) + starts + bundled + q
}
```

```js path=__tests__/fixtures/bun-lint/base/src/zoo.js
export const zebra = 'zebra';
```

```js path=__tests__/fixtures/bun-lint/html-templates/sample.config.mjs
import { withHtml, withTypescript } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withHtml({ templateFiles: ['src/**/*.ts'] }),
];
```

```ts path=__tests__/fixtures/bun-lint/html-templates/src/card.ts
/** Tags a template as HTML. */
const html = String.raw;

/** A card with several mistakes. */
export const card = (name: string) => {
  return html`<div id="a"><button>${name}</button><img src='a.png'><a target="_blank" href="https://example.com">b</a><div id="a"></div></div>`;
};
```

```json path=__tests__/fixtures/bun-lint/html-templates/tsconfig.json
{
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "target": "ES2022",
    "types": []
  },
  "include": ["src"]
}
```

```js path=__tests__/fixtures/bun-lint/html/sample.config.mjs
import { withHtml } from '@dabay6/eslint-config';

export default withHtml({ pageFiles: ['src/page.html'] });
```

```html path=__tests__/fixtures/bun-lint/html/src/fragment.html
<ul>
<li><IMG src="a.png" SRC="b.png"></li>


</ul>
```

```html path=__tests__/fixtures/bun-lint/html/src/page.html
<html>
<body>
<h1>One</h1><h1>Two</h1>
<img src="a.png">
<div id="a" class="b  c"></div><div id="a"></div>
<button>Go</button><a href='b' target="_blank">b</a>
<center>old</center>
<li>loose</li>
</body>
</html>
```

```js path=__tests__/fixtures/bun-lint/ink/sample.config.mjs
import { withInk } from '@dabay6/eslint-config';

export default withInk({ tsconfigRootDir: import.meta.dirname });
```

```tsx path=__tests__/fixtures/bun-lint/ink/src/status.tsx
export const Status = ({ isOnline }: { isOnline: boolean }) => {
  return <section title={ 'status' } className="status">{isOnline ? <b></b> : <i />}</section>;
};
```

```ts path=__tests__/fixtures/bun-lint/ink/src/typings/jsx.d.ts
/** The JSX this sample uses, declared here because the repository installs no JSX library. */
declare namespace JSX {
  /** What a JSX expression evaluates to. */
  type Element = { readonly kind: 'element' };
  /** The elements this sample uses, with any attributes. */
  type IntrinsicElements = Record<string, Record<string, unknown>>;
}
```

```js path=__tests__/fixtures/bun-lint/modularity/sample.config.mjs
import { withModularity, withTypescript } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withModularity({ rootDir: import.meta.dirname }),
];
```

```js path=__tests__/fixtures/bun-lint/preact/sample.config.mjs
import { withPreact } from '@dabay6/eslint-config';

export default withPreact({ tsconfigRootDir: import.meta.dirname });
```

```tsx path=__tests__/fixtures/bun-lint/preact/src/card.test.tsx
import { render, screen } from "@testing-library/preact";

declare const expect: (value: unknown) => { toBe: (expected: unknown) => void; toBeTruthy: () => void };
declare const test: (name: string, run: () => void) => void;

test("shows the card", () => {
  const { container } = render(<section />);
  const button = container.querySelector("button");

  screen.debug();
  expect(screen.queryByText("card")).toBeTruthy();
  expect(button.disabled).toBe(true);
  screen.findByText("late");
});
```

```tsx path=__tests__/fixtures/bun-lint/preact/src/card.tsx
export const LIMIT = { value: 3 };

export const Card = ({ isOnline }: { isOnline: boolean }) => {
  return <section title={ 'card' } className="card">{isOnline ? <b></b> : <i />}</section>;
};
```

```ts path=__tests__/fixtures/bun-lint/preact/src/typings/jsx.d.ts
/** The JSX this sample uses, declared here because the repository installs no JSX library. */
declare namespace JSX {
  /** What a JSX expression evaluates to. */
  type Element = { readonly kind: 'element' };
  /** The elements this sample uses, with any attributes. */
  type IntrinsicElements = Record<string, Record<string, unknown>>;
}
```

```js path=__tests__/fixtures/bun-lint/react/sample.config.mjs
import { withReact } from '@dabay6/eslint-config';

export default withReact({ formatter: 'biome', tsconfigRootDir: import.meta.dirname });
```

```ts path=__tests__/fixtures/bun-lint/react/src/helper.ts
export const helper = (value: unknown) => { return value; };
```

```ts path=__tests__/fixtures/bun-lint/react/src/types/user-card.props.ts
/** Props accepted by the card. */
export type UserCard = { name: string };
```

```ts path=__tests__/fixtures/bun-lint/react/src/typings/jsx.d.ts
/** The JSX this sample uses, declared here because the repository installs no JSX library. */
declare namespace JSX {
  /** What a JSX expression evaluates to. */
  type Element = { readonly kind: 'element' };
  /** The elements this sample uses, with any attributes. */
  type IntrinsicElements = Record<string, Record<string, unknown>>;
}
```

```tsx path=__tests__/fixtures/bun-lint/react/src/user-card.test.tsx
import { render, screen } from "@testing-library/react";

declare const expect: (value: unknown) => { toBe: (expected: unknown) => void; toBeTruthy: () => void };
declare const test: (name: string, run: () => void) => void;

test("shows the card", () => {
  const { container } = render(<section />);
  const button = container.querySelector("button");

  screen.debug();
  expect(screen.queryByText("card")).toBeTruthy();
  expect(button.disabled).toBe(true);
  screen.findByText("late");
});
```

```tsx path=__tests__/fixtures/bun-lint/react/src/user-card.tsx
import { helper } from './helper';
import React from 'react';

export const LIMIT = { value: 3 };

export const UserCard = ({ name, isOnline }: { name: string; isOnline: boolean }) => {
  const [first, ...rest] = name;

  return <section title={ name } className="card" children={first}>{isOnline ? <b></b> : <i>{rest}</i>}{helper(React)}</section>;
};
```

```json path=__tests__/fixtures/bun-lint/react/tsconfig.json
{
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "target": "ES2022",
    "types": []
  },
  "include": ["src"]
}
```

```js path=__tests__/fixtures/bun-lint/tailwind/sample.config.mjs
import { withTailwind, withTypescript } from '@dabay6/eslint-config';
import path from 'node:path';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withTailwind(),
  { settings: { tailwindcss: { config: path.join(import.meta.dirname, 'tailwind.config.cjs') } } },
];
```

```tsx path=__tests__/fixtures/bun-lint/tailwind/src/badge.tsx
export const Badge = () => {
  return <span className="text-white bg-red-500">badge</span>;
};

export const Wide = () => {
  return <span className="overflow-hidden text-ellipsis whitespace-nowrap m-[1.25rem]">wide</span>;
};

export const Unsure = () => {
  return <span className="block flex">unsure</span>;
};

export const Shifted = () => {
  return <span className="-top-[5px]">shifted</span>;
};
```

```ts path=__tests__/fixtures/bun-lint/tailwind/src/typings/jsx.d.ts
/** The JSX this sample uses, declared here because the repository installs no JSX library. */
declare namespace JSX {
  /** What a JSX expression evaluates to. */
  type Element = { readonly kind: 'element' };
  /** The elements this sample uses, with any attributes. */
  type IntrinsicElements = Record<string, Record<string, unknown>>;
}
```

```js path=__tests__/fixtures/bun-lint/tailwind/tailwind.config.cjs
module.exports = { content: ['./src/**/*.tsx'], plugins: [], theme: { extend: {} } };
```

```json path=__tests__/fixtures/bun-lint/tailwind/tsconfig.json
{
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "target": "ES2022",
    "types": []
  },
  "include": ["src"]
}
```

```js path=__tests__/fixtures/bun-lint/typescript/sample.config.mjs
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ bun: true, tsconfigRootDir: import.meta.dirname });
```

```ts path=__tests__/fixtures/bun-lint/typescript/src/conventions.ts
import { type Beta, alpha } from "./types/names.type"
import fs from 'node:fs'
import { alpha as again } from './types/names.type';

namespace Old { export const value = 1 }

type Local = { b: string, a: number };

export interface Shape { Zed: string; alpha: Beta }

export const useThing = (): { value: number } => { return { value: 1 } };

export function pick<T>(value: T, options: { deep: boolean }) {
  let x = new Array(3);
  if (options.deep == true) { return fs.readFileSync('a') }
  return [value, alpha, again, Old.value, x].concat([]) as unknown as Local;
}
```

```ts path=__tests__/fixtures/bun-lint/typescript/src/imports.ts
// cspell:ignore sqlte
import { file } from 'bun';
import { dlopen } from 'bun:ffi';
import { jscDescribe } from 'bun:jsc';
import { Database } from 'bun:sqlite';
import { expect } from 'bun:test';
import inspector from 'inspector';
import nodeInspector from 'node:inspector';
import inspectorPromises from 'node:inspector/promises';
import repl from 'node:repl';
import sea from 'node:sea';
import { DatabaseSync } from 'node:sqlite';
import misspelled from 'node:sqlte';
import test from 'node:test';
import reporters from 'node:test/reporters';
import traceEvents from 'node:trace_events';

export const loaded = [
  file,
  dlopen,
  jscDescribe,
  Database,
  expect,
  inspector,
  nodeInspector,
  inspectorPromises,
  repl,
  sea,
  DatabaseSync,
  misspelled,
  test,
  reporters,
  traceEvents,
];
```

```ts path=__tests__/fixtures/bun-lint/typescript/src/type-aware.ts
declare const anything: any;
declare const maybe: string | undefined;
declare const load: () => Promise<string>;
declare const each: (callback: () => void) => void;

class Counter {
  count = 0;

  next() {
    return this.count + 1;
  }
}

export const promises = async (counter: Counter) => {
  load();
  await counter.count;
  each(load);

  const { next } = counter;

  return next;
};

export const unsafe = (input: string): string => {
  const copy = anything;

  anything.run();
  input.concat(anything);

  return anything;
};

export const conditions = (input: string, list: number[]) => {
  const name = maybe || 'nobody';
  const same = input as string;

  if (input === undefined) {
    return `${list} ${{ name }}`;
  }

  for (const index in list) {
    each(() => each(() => undefined));
  }

  return same + name;
};

export const idle = async () => {
  return 1;
};
```

```ts path=__tests__/fixtures/bun-lint/typescript/src/types/names.type.ts
export type Beta = 'b' | 'a';
export const alpha = 'alpha';
```

```js path=__tests__/fixtures/bun-lint/vue/sample.config.mjs
import { withVue } from '@dabay6/eslint-config';

export default withVue({ tsconfigRootDir: import.meta.dirname });
```

```vue path=__tests__/fixtures/bun-lint/vue/src/bad-card.vue
<script setup lang="ts">
import missing from './missing';
import { load } from "./load";

const props = defineProps<{ items: { id: number, name: string }[] }>()
let count = props.items.length
const q = new Array(2);

load()
// eslint-disable-next-line no-debugger -- the comment hides this finding
debugger;
</script>

<template>
  <div>
    <p v-for="item in props.items" v-if="item">{{item.name}}</p><img src="a.png" class="b" id="c">
    <a v-bind:href="missing" @click='count++'>{{ q }}</a>
  </div>
</template>
```

```ts path=__tests__/fixtures/bun-lint/vue/src/load.ts
export const load = async (value?: any): Promise<string> => {
  let text = value.name;

  return text
}
```

```json path=__tests__/fixtures/bun-lint/vue/tsconfig.json
{
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "target": "ES2022",
    "types": []
  },
  "include": ["src"]
}
```

```js path=__tests__/fixtures/bun-lint/workspace/sample.config.mjs
import { withTypescript, withWorkspace } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withWorkspace({
    crossCutting: ['test-utils'],
    graph: {
      core: ['types'],
      shell: { canImport: ['core'], path: 'apps/*' },
      'test-utils': ['core', 'types'],
      types: [],
      ui: ['core', 'types'],
    },
    rootDir: import.meta.dirname,
    scope: '@fix',
  }),
];
```

```js path=__tests__/fixtures/bun-lint/zod/sample.config.mjs
import { withTypescript, withZod } from '@dabay6/eslint-config';

export default [...withTypescript({ tsconfigRootDir: import.meta.dirname }), ...withZod({ version: 4 })];
```

```ts path=__tests__/fixtures/bun-lint/zod/src/schemas/user.schema.ts
import { z } from 'zod';

/** A user, with several mistakes. */
export const User = z.object({
  active: z.coerce.boolean(),
  age: z.number().int().finite(),
  id: z.string().uuid(),
  name: z.string().optional().default('nobody'),
  note: z.any(),
}).strict();

/** A role. */
export const RoleSchema = z.union([z.literal('admin'), z.literal('guest')]);
```

```json path=__tests__/fixtures/bun-lint/zod/tsconfig.json
{
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "target": "ES2022",
    "types": []
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Write the check**

```js path=scripts/bun-lint/sample-sets.mjs
/**
 * The sample sets of `npm run check:bun-lint`, one per factory (SAMPLE-1). Each is a folder under
 * `__tests__/fixtures/bun-lint/` with its own ESLint config, stored as `sample.config.mjs`, laid over
 * `base`, an existing fixture project, when it names one.
 *
 * `cover` says what ESLint has to report for agreement to mean something (SAMPLE-4): `every-plugin`
 * needs a finding from every plugin the set's config turns on; `own-rules` needs one from every plugin
 * the `typescript` set doesn't have, and findings from the rules the set's own factory adds.
 */
export const SAMPLE_SETS = [
  { cover: 'every-plugin', name: 'base' },
  { cover: 'every-plugin', name: 'typescript' },
  { cover: 'every-plugin', name: 'vue' },
  { cover: 'own-rules', name: 'react' },
  { base: 'preact-app', cover: 'own-rules', name: 'preact' },
  { base: 'ink-app', cover: 'own-rules', name: 'ink' },
  { cover: 'own-rules', name: 'html' },
  { cover: 'own-rules', name: 'html-templates' },
  { cover: 'own-rules', name: 'zod' },
  { cover: 'own-rules', name: 'tailwind' },
  { base: 'arch-app', cover: 'own-rules', name: 'architecture' },
  { base: 'mod-pkg', cover: 'own-rules', name: 'modularity' },
  { base: 'workspace', cover: 'own-rules', name: 'workspace' },
];
```

```js path=scripts/bun-lint/compare.mjs
/**
 * Compares what two linters reported and what their fixes left (CHECK-2, CHECK-3 and CHECK-5). Nothing
 * here runs a linter or reads a file, so it can be tested in memory.
 */
import path from 'node:path';

/** ESLint's number for a finding of severity `error`. */
const ERROR = 2;

/**
 * One line per finding: file, position, rule and severity. The message is left out, because its wording
 * can differ between the two linters.
 *
 * @param results - A linter's JSON report.
 * @param root - The folder the linter ran in.
 * @returns {string[]} The findings, repeated ones included.
 */
export const findingsOf = (results, root) => {
  return results.flatMap((result) => {
    const file = path.relative(root, result.filePath).split(path.sep).join('/');

    return result.messages.map((message) => {
      const severity = message.severity === ERROR ? 'error' : 'warning';

      return `${file}:${message.line}:${message.column} ${message.ruleId ?? 'no rule'} (${severity})`;
    });
  });
};

/**
 * The entries of `left` that `right` lacks, counting repeats: two in `left` and one in `right` leave one.
 *
 * @param {string[]} left - The entries to look for.
 * @param {string[]} right - The entries to look in.
 * @returns {string[]} The entries only `left` has.
 */
export const onlyIn = (left, right) => {
  const rest = [...right];

  return left.filter((entry) => {
    const index = rest.indexOf(entry);

    if (index === -1) {
      return true;
    }

    rest.splice(index, 1);

    return false;
  });
};

/**
 * What differs between the two linters on one sample set, one line each.
 *
 * @param bun - Bun's findings and its fixed files, each file's text by its path.
 * @param eslint - The same from ESLint.
 * @returns {string[]} The differences, none when the two agree.
 */
export const differencesOf = (bun, eslint) => {
  const files = [...new Set([...Object.keys(bun.fixed), ...Object.keys(eslint.fixed)])].sort();

  return [
    ...onlyIn(bun.findings, eslint.findings).map((finding) => {
      return `only bun lint reports ${finding}`;
    }),
    ...onlyIn(eslint.findings, bun.findings).map((finding) => {
      return `only ESLint reports ${finding}`;
    }),
    ...files.flatMap((file) => {
      return fixDifference(file, bun.fixed[file], eslint.fixed[file]);
    }),
  ];
};

/** The first line where the two fixed texts of `file` part, as a difference, or nothing when they are the same. */
const fixDifference = (file, bunText = '', eslintText = '') => {
  if (bunText === eslintText) {
    return [];
  }

  const bunLines = bunText.split('\n');
  const eslintLines = eslintText.split('\n');
  const index = bunLines.findIndex((line, position) => {
    return line !== eslintLines[position];
  });
  const at = index === -1 ? bunLines.length : index;

  return [
    `--fix leaves ${file} different from line ${at + 1}:\n` +
      `    bun lint: ${bunLines[at] ?? '(end of file)'}\n` +
      `    ESLint:   ${eslintLines[at] ?? '(end of file)'}`,
  ];
};
```

```js path=scripts/bun-lint/coverage.mjs
/**
 * Checks that a sample set gives the linters enough to report for their agreement to mean something
 * (SAMPLE-4 and SAMPLE-5).
 */

/** How many of its own factory's rules an `own-rules` set has to break, or all of them when it adds fewer. */
const OWN_RULES_NEEDED = 3;

/**
 * The plugin a rule belongs to: the part of its name before the last slash, or `eslint` for a core rule.
 *
 * @param rule - The rule's full name.
 * @returns The plugin's name.
 */
export const pluginOf = (rule) => {
  return rule.includes('/') ? rule.slice(0, rule.lastIndexOf('/')) : 'eslint';
};

/** The plugins of `rules`, each once. */
const pluginsOf = (rules) => {
  return new Set(rules.map(pluginOf));
};

/**
 * What a sample set is missing, one line each.
 *
 * @param set - The set, from `SAMPLE_SETS`.
 * @param enabled - The rules the set's config turns on for its files.
 * @param reported - The rules ESLint reported in the set.
 * @param plain - The rules the `typescript` set's config turns on.
 * @returns What is missing, nothing when the set covers enough.
 */
export const gapsOf = (set, enabled, reported, plain) => {
  const own = enabled.filter((rule) => {
    return !plain.includes(rule);
  });
  const plainPlugins = pluginsOf(plain);
  const covered = pluginsOf(reported);
  const missing = [...pluginsOf(enabled)].filter((plugin) => {
    const needed = set.cover === 'every-plugin' || !plainPlugins.has(plugin);

    return needed && !covered.has(plugin);
  });
  const gaps = missing.map((plugin) => {
    return `no finding from the plugin ${plugin}`;
  });

  if (set.cover === 'own-rules') {
    const broken = own.filter((rule) => {
      return reported.includes(rule);
    });
    const needed = Math.min(OWN_RULES_NEEDED, own.length);

    if (own.length === 0 || broken.length < needed) {
      gaps.push(`findings from ${broken.length} of its factory's own rules, needs ${Math.max(needed, 1)}`);
    }
  }

  return gaps;
};
```

```js path=scripts/check-bun-lint.mjs
/**
 * Runs `bun lint` and ESLint over every sample set and fails when they disagree (CHECK-1 to CHECK-7):
 * on what they report, on what `--fix` leaves, or because one of them could not lint everything. Run
 * after `npm run build`: the samples import the built package, as a consumer does.
 *
 * Each linter gets its own copy of each set under `.bun-lint/`, which git ignores. The copies have to be
 * inside the repository, so the samples' `@dabay6/eslint-config` resolves to this package.
 */
import { ESLint } from 'eslint';
import fs from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plugin as typescriptPlugin } from 'typescript-eslint';

import { differencesOf, findingsOf } from './bun-lint/compare.mjs';
import { gapsOf } from './bun-lint/coverage.mjs';
import { BUN, lint, run, textsOf } from './bun-lint/linters.mjs';
import { SAMPLE_SETS } from './bun-lint/sample-sets.mjs';

/** The repository's root. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Where the sample sets and the fixture projects they start from live. */
const FIXTURES = path.join(ROOT, '__tests__', 'fixtures');

/** Where each run's copies go. */
const COPIES = path.join(ROOT, '.bun-lint');

/** How many type-aware rules the `typescript` set has to break (SAMPLE-5). */
const TYPE_AWARE_NEEDED = 10;

/** Processors one sample set keeps busy, with both linters running. */
const PROCESSORS_PER_SET = 4;

/** The newest change time of a file under `folder`, in milliseconds, or 0 when the folder is missing. */
const newestChange = (folder) => {
  if (!fs.existsSync(folder)) {
    return 0;
  }

  return Math.max(
    0,
    ...fs.readdirSync(folder, { recursive: true }).map((file) => {
      return fs.statSync(path.join(folder, String(file))).mtimeMs;
    })
  );
};

/**
 * Copies a sample set, laid over the fixture project it starts from, to `to`. The set's config gets its
 * real name only there: under it, ESLint would use it for any fixture file linted by path.
 */
const copySet = ({ base, name }, to) => {
  if (base !== undefined) {
    fs.cpSync(path.join(FIXTURES, base), to, { recursive: true });
  }

  fs.cpSync(path.join(FIXTURES, 'bun-lint', name), to, { recursive: true });
  fs.renameSync(path.join(to, 'sample.config.mjs'), path.join(to, 'eslint.config.mjs'));
};

/** What one linter reports on its copy of a set, and the files its `--fix` leaves. */
const outcomeOf = async (linter, root) => {
  const report = await lint(linter, root);

  await lint(linter, root, true);

  return { findings: findingsOf(report, root), fixed: textsOf(root), report };
};

/** The rules the config in `root` turns on for any of the files in `report`. */
const enabledRules = async (root, report) => {
  const eslint = new ESLint({ cwd: root });
  const configs = await Promise.all(
    report.map((file) => {
      return eslint.calculateConfigForFile(file.filePath);
    })
  );

  return [
    ...new Set(
      configs.flatMap((config) => {
        return Object.entries(config.rules ?? {})
          .filter(([, setting]) => {
            return setting[0] !== 0;
          })
          .map(([rule]) => {
            return rule;
          });
      })
    ),
  ];
};

/** The rules a report has findings from, each once. */
const reportedRules = (report) => {
  return [
    ...new Set(
      report.flatMap((file) => {
        return file.messages
          .map((message) => {
            return message.ruleId;
          })
          .filter((rule) => {
            return rule !== null;
          });
      })
    ),
  ];
};

/** Whether a rule needs TypeScript's types. */
const isTypeAware = (rule) => {
  return typescriptPlugin.rules[rule.replace('@typescript-eslint/', '')]?.meta.docs?.requiresTypeChecking === true;
};

/** Runs both linters over one set, and returns its rules and how the linters differ. */
const checkSet = async (set, copies) => {
  const roots = { bun: path.join(copies, 'bun', set.name), eslint: path.join(copies, 'eslint', set.name) };

  copySet(set, roots.bun);
  copySet(set, roots.eslint);

  const [bun, eslint] = await Promise.allSettled([outcomeOf('bun', roots.bun), outcomeOf('eslint', roots.eslint)]);
  const stopped = [bun, eslint].flatMap((outcome) => {
    return outcome.status === 'rejected' ? [outcome.reason.message] : [];
  });

  if (stopped.length > 0) {
    return { enabled: [], findings: 0, problems: stopped, reported: [], set, stopped: true };
  }

  return {
    enabled: await enabledRules(roots.eslint, eslint.value.report),
    findings: eslint.value.findings.length,
    problems: differencesOf(bun.value, eslint.value),
    reported: reportedRules(eslint.value.report),
    set,
    stopped: false,
  };
};

/** Runs `check` on each item, at most `limit` at a time, and returns the results in order. */
const mapLimited = async (items, limit, check) => {
  const results = [];
  const queue = [...items.entries()];
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const [index, item] = next;

      results[index] = await check(item);
    }
  };

  await Promise.all(Array.from({ length: limit }, worker));

  return results;
};

/** Stops the check when the built package is missing or older than its source, or Bun isn't installed whole. */
const requireSetup = async () => {
  if (newestChange(path.join(ROOT, 'dist')) <= newestChange(path.join(ROOT, 'src'))) {
    throw new Error('dist is missing or older than src: run `npm run build` first');
  }

  const { version } = JSON.parse(fs.readFileSync(path.join(BUN, '..', '..', 'package.json'), 'utf8'));
  const installed = await run(BUN, ['--version'], ROOT);

  if (installed.stdout.trim() !== version) {
    throw new Error(`the bun package is ${version}, but its program did not say so: run \`npm rebuild bun\``);
  }

  return version;
};

/**
 * Adds to each result what its set is missing (SAMPLE-4 and SAMPLE-5). Every set is measured against the
 * `typescript` one, so when a linter stopped there, that failure stands alone.
 */
const addGaps = (results) => {
  const typescript = results.find((result) => {
    return result.set.name === 'typescript';
  });

  if (typescript.stopped) {
    return;
  }

  const typeAware = typescript.reported.filter(isTypeAware);

  if (typeAware.length < TYPE_AWARE_NEEDED) {
    typescript.problems.push(`findings from ${typeAware.length} type-aware rules, needs ${TYPE_AWARE_NEEDED}`);
  }

  for (const result of results.filter(({ stopped }) => {
    return !stopped;
  })) {
    result.problems.push(...gapsOf(result.set, result.enabled, result.reported, typescript.enabled));
  }
};

/** Runs the whole check, and returns whether it passed. */
const main = async () => {
  const version = await requireSetup();

  fs.mkdirSync(COPIES, { recursive: true });

  const copies = fs.mkdtempSync(path.join(COPIES, 'run-'));

  try {
    const limit = Math.max(1, Math.floor(availableParallelism() / PROCESSORS_PER_SET));
    const results = await mapLimited(SAMPLE_SETS, limit, (set) => {
      return checkSet(set, copies);
    });

    addGaps(results);

    for (const { findings, problems, set } of results) {
      process.stdout.write(`${problems.length === 0 ? 'ok  ' : 'FAIL'} ${set.name}: ${findings} findings\n`);

      for (const problem of problems) {
        process.stdout.write(`  - ${problem}\n`);
      }
    }

    const failed = results.filter((result) => {
      return result.problems.length > 0;
    });

    process.stdout.write(
      failed.length === 0
        ? `check:bun-lint: Bun ${version} and ESLint ${ESLint.version} agree on all ${results.length} sample sets\n`
        : `check:bun-lint: ${failed.length} of ${results.length} sample sets failed\n`
    );

    return failed.length === 0;
  } finally {
    fs.rmSync(copies, { force: true, recursive: true });
  }
};

process.exitCode = (await main()) ? 0 : 1;
```

```json edit path=package.json
<<<<<<< find
    "check:dist": "node scripts/check-dist.mjs",
=======
    "check:dist": "node scripts/check-dist.mjs",
    "check:bun-lint": "node scripts/check-bun-lint.mjs",
>>>>>>> replace
```

```text edit path=.gitignore
<<<<<<< find
.claude/settings.local.json
=======
.claude/settings.local.json
# The copies `npm run check:bun-lint` and its tests lint and fix.
.bun-lint/
>>>>>>> replace
```

- [ ] **Step 4: Run the tests and the check**

Run: `npx vitest run __tests__/bun-lint-compare.test.ts __tests__/bun-lint-behavior.test.ts && npm run build && npm run check:bun-lint`
Expected: PASS, then `check:bun-lint: Bun 1.5.0 and ESLint 10.6.0 agree on all 13 sample sets`.

- [ ] **Step 5: Commit**

Run: `git add -A && git commit -m "test: check that bun lint and ESLint agree on sample projects"`
Expected: one commit, with nothing under `.bun-lint/`.

### Task 4: The guide and the CI job

**Implements:** CHECK-8, VER-1 to VER-3, VER-1a, GUIDE-1 to GUIDE-4, GUIDE-3a, GUIDE-3b, GUIDE-3c

**Test:** `npx vitest run __tests__/bun-lint-guide.test.ts`

**Files:**
- Create: `site/guide/bun-lint.md`, `__tests__/bun-lint-guide.test.ts`
- Modify: `site/.vitepress/config.mts`, `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: the npm script `check:bun-lint` from task 3, the `bun` version from task 1.
- Produces: the page `/guide/bun-lint`, and the CI job `bun-lint`, which the required `ci` job waits for.

VER-3 is kept by these two together: a newer Bun in `devDependencies` fails the guide test until the guide names it, and the CI job until the linters agree.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/bun-lint-guide.test.ts
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

type Manifest = { devDependencies: Record<string, string> };

const guide = fs.readFileSync('site/guide/bun-lint.md', 'utf8');
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8')) as Manifest;

/** The CI workflow's `bun-lint` job, from its key to the next job. */
const job = ci.slice(ci.indexOf('\n  bun-lint:\n'), ci.indexOf('\n  site:\n'));

describe('the bun lint guide', () => {
  test('names the one Bun version this repository checks with (VER-1a)', () => {
    const { bun } = manifest.devDependencies;

    expect(bun).toMatch(/^\d+\.\d+\.\d+$/);
    expect(guide.match(/\bBun \d+\.\d+\.\d+/g)).toEqual([`Bun ${bun}`]);
  });

  test('shows how to read the version of an installed release (VER-1)', () => {
    expect(guide).toContain('npm view @dabay6/eslint-config@<your version> devDependencies.bun');
  });

  test('is linked from the sidebar (GUIDE-1)', () => {
    expect(fs.readFileSync('site/.vitepress/config.mts', 'utf8')).toContain('/guide/bun-lint');
  });
});

describe('the bun lint job in CI (CHECK-8)', () => {
  test('runs the check on Linux and Windows', () => {
    expect(job).toContain('os: [ubuntu-latest, windows-latest]');
    expect(job).toContain('npm run check:bun-lint');
  });

  test('is one the ci job waits for', () => {
    expect(ci).toMatch(/needs: \[[^\]]*\bbun-lint\b[^\]]*\]/);
  });
});
```

Run: `npx vitest run __tests__/bun-lint-guide.test.ts`
Expected: FAIL, the guide page doesn't exist.

- [ ] **Step 2: Write the page and the job**

````md path=site/guide/bun-lint.md
# Linting with `bun lint`

[`bun lint`](https://bun.com/docs/lint) is the linter built into Bun since 1.5. It reads your existing
`eslint.config.*`, so a project can lint with it and keep this config and all of its rules. It is much
faster, because it runs ESLint's and typescript-eslint's rules natively and checks types itself.

## Switch to it

1. Upgrade `@dabay6/eslint-config`, then install the Bun version your release was checked with, exactly:

   ```sh
   npm view @dabay6/eslint-config@<your version> devDependencies.bun
   npm install --save-dev --save-exact bun@<that version>
   ```

   The code on `main`, which this page follows, is checked with Bun 1.5.0. That can be ahead of the
   latest release.
2. Change the script. Beside [Biome](./biome), it becomes:

   ```json
   { "scripts": { "lint": "biome check . && bun lint" } }
   ```

3. If your code imports Bun's own modules, [turn on `bun`](#bun-imports).

Stay on that Bun version until a release of this package names a newer one. Bun's built-in rules change
with its releases, so another version can report different things.

**Keep `eslint` installed.** The config loads its plugins, Bun hands `.vue` and `.html` files to it, and
your editor goes on using it: Bun has no editor support.

## `bun: true` — imports of Bun's own modules {#bun-imports}

When ESLint runs on Node, as it usually does in an editor, `import-x/no-unresolved` reports `bun`,
`bun:test`, `bun:sqlite` and Bun's other modules. In a project that runs on Bun, accept them:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ bun: true, tsconfigRootDir: import.meta.dirname });
```

`withBase` and every factory built on it take the option. A preset (`dabay6.configs.typescript`) takes
none, so call its factory instead.

`bun lint` accepts these imports either way. So a project that runs on Node and lints only with
`bun lint` isn't told about a mistaken `bun:*` import.

### Built-in modules newer than Node 22

Under `bun lint` this config accepts the built-in modules of Node 22. ESLint on a newer Node also accepts
the ones added since. To accept another under both, add it to the rule's `ignore` list, and keep `^#`,
which `withTypescript` sets for `#` imports:

```js
export default withTypescript({
  overrides: { 'import-x/no-unresolved': ['error', { ignore: ['^#', '^node:newer$'] }] },
});
```

## What differs from ESLint

- **Your `lint` script.** Plain `bun lint` runs it when the project has one, once, even when it calls
  `bun lint` itself. `bun lint --no-script` lints directly.
- **`--cache` does nothing.** Every run lints every file.
- **Types** are checked as TypeScript 7.1 does, whatever `typescript` version is installed. A type-aware
  rule can differ from ESLint's for that reason.
- **Suppression comments.** Where the two linters differ on a rule, either one's `--fix` can delete an
  `eslint-disable` comment the other needs, because this config reports unused ones.

## When Bun can't run a rule

No rule this package turns on is known to need this. A rule you add yourself might, if it reads types in
a way Bun doesn't offer to JavaScript rules.

**Bun names a rule it skipped, and exits with code 2.** Leave the rule on, so your editor still shows it
and `bun lint --fix` keeps its suppression comments. Have Bun carry on, and run ESLint for that rule:

```json
{ "scripts": { "lint": "bun lint --allow-unsupported && eslint -c eslint.extra.config.mjs ." } }
```

`eslint.extra.config.mjs` turns on only that rule. Set `reportUnusedDisableDirectives` to `'off'` in it,
or ESLint reports every other rule's `eslint-disable` comments as unused, and `--fix` deletes them:

```js
import { parser } from 'typescript-eslint';

import local from './lint/local-plugin.js';

export default [
  {
    files: ['**/*.ts'],
    languageOptions: { parser, parserOptions: { projectService: true } },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    plugins: { local },
    rules: { 'local/typed': 'error' },
  },
];
```

**Bun stops with an error that names a rule.** Nothing was linted. Keep using ESLint until the rule or
Bun is fixed.

## What is checked

CI runs `bun lint` and ESLint over sample projects written to break the rules, one for each factory, on
Linux and Windows. It fails when they report different findings, or when `--fix` leaves different files.
macOS isn't checked. There are no known differences.
````

```ts edit path=site/.vitepress/config.mts
<<<<<<< find
  { items: [{ link: '/guide/biome', text: 'Using Biome' }], text: 'Formatter' },
=======
  { items: [{ link: '/guide/biome', text: 'Using Biome' }], text: 'Formatter' },
  { items: [{ link: '/guide/bun-lint', text: 'Using bun lint' }], text: 'Linter' },
>>>>>>> replace
```

```yaml edit path=.github/workflows/ci.yml
<<<<<<< find

  # The documentation site is a package of its own (site/package.json). Its
=======

  # `bun lint` and ESLint must agree on every sample set, on both systems the
  # guide names. The samples import the built dist, so build first.
  bun-lint:
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, windows-latest]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22.x
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npm run check:bun-lint

  # The documentation site is a package of its own (site/package.json). Its
>>>>>>> replace
<<<<<<< find
    needs: [build, typecheck, lint, test, commitlint, site]
=======
    needs: [build, typecheck, lint, test, bun-lint, commitlint, site]
>>>>>>> replace
```

- [ ] **Step 3: Run the test and build the site**

Run: `npx vitest run __tests__/bun-lint-guide.test.ts`
Expected: PASS.

Run: `npm --prefix site ci && npm --prefix site run docs:build`
Expected: the build completes, with no dead link.

- [ ] **Step 4: Commit**

Run: `git add -A && git commit -m "feat: document linting with bun lint and check it in CI"`
Expected: one commit.

### Task 5: See it work, on the samples and on the monorepo

**Implements:** PROOF-1 to PROOF-3

**Files:** none.

**Interfaces:**
- Consumes: the packed build of this branch, `differencesOf` and `findingsOf` from task 3.
- Produces: the proof report in the work item's report folder.

**Check:** Three things. First, in a small project outside this repository with this branch's packed build and Bun 1.5.0 installed, a file with a deliberate mistake, an import of `node:sqlite` and one of `bun:test`: with `bun: true`, `npx eslint .` and `bun lint` both report the mistake and neither import, and without it ESLint reports `bun:test`. Second, the pull request's CI shows the `bun-lint` job passing on Linux and on Windows. Third, on a scratch copy of the monorepo with the packed build installed, the session runs both linters over every package, as it is and with at least 300 files damaged across its packages; the report, which the owner reads before accepting the work, gives the commit, the commands, the count of findings, every difference and how it was settled, and the times.
