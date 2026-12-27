# Move eslint-config to commit-config 2.0.0: implementation plan

<!-- cspell:ignore alphabetising behaviour cancelled cancelling favour generalisation generalises grey honours labelled -->
<!-- cspell:ignore lifes modelled neighbour normalised parameterised -->
<!-- cspell:words aeiou affordances antislop artboard azat backlink combinators destructures dogfooded dogfooding -->
<!-- cspell:words dogfoods enoent eresolve evenodd fallowrc hashtable impls importability kitajs misconfig notmatch -->
<!-- cspell:words pkgs realpath repotting splittable subfolders typechecks unhoistable unshadowed upstreaming -->

**Goal:** This repository uses `@dabay6/commit-config` 2.0.0 as its README sets it up, and every file git tracks passes its check, on each commit and in CI.

**Architecture:** The package's own hooks, spelling settings and check replace this repository's copies of them. `commit-config.jsonc` holds what is this repository's own: its words, one skipped file and three exceptions. British spellings in old documents are corrected first, so the check passes from the commit that brings it in. Nothing in the published package changes.

**Spec:** docs/specs/2026-12-26-move-to-commit-config-2-design.md

**Implements:** SETUP-1 to SETUP-3, SPELL-1 to SPELL-5, SPELL-2a, CI-1 to CI-3, REL-1, DONE-1 to DONE-3, DONE-2a

## Global constraints

- `@dabay6/commit-config` is pinned to exactly 2.0.0. `husky`, `cspell` and `@commitlint/cli` leave `devDependencies`, and the `spell` script goes.
- The files `setup` writes are committed as it wrote them. Nothing outside `commit-config.jsonc` changes how the package works here.
- `docs/specs/` and `docs/plans/` are never skipped.
- A correction in an old document changes the spelling of a word and nothing else.
- No commit here is a `feat`, a `fix` or a `deps`, or marked as breaking, so release-please publishes nothing (REL-1).
- `yak.json` stays as it is (SETUP-3), and so do the `cspell:` comments already in files (SPELL-5).

## Decisions

- **The corrections go first, the package second** (my call). Task 1 is committed under today's hook, and Task 2 under the new ones, which find nothing left to refuse.
- **`setup`'s files are in this plan in full, and `setup` still runs** (my call). You approve what goes in; running it then marks the two hooks executable, which a block cannot, and would show any difference from what it writes.
- **The CI job is displayed as "Spelling and commit messages"** (my call).
- **One small test holds the CI step** (my call), `__tests__/commit-check.test.ts`. The package's check covers its own setup but does not look at `ci.yml`, so nothing else would notice the step going missing. It reads the workflow as text, as `__tests__/publish-workflows.test.ts` does.
- **The settings have no test** (my call): the package refuses a wrong setting itself.
- **The two plans that quote both words share one exception** (my call), so there are three exceptions for the four files.
- **The lock file was written by npm 10.9.9,** which `packageManager` names. Besides the package and what it replaces, it moves `ajv` to 8.21.0 and `fast-deep-equal` to 3.1.5, since the package pins that `ajv`.

## Review focus

Each of these was tried on 2026-12-26 in a throwaway copy holding exactly the files this plan leaves:

- **A correction that changes more than a word.** `git diff --word-diff` in Task 1 shows each changed word, and there must be 35.
- **A hook that is not executable is silently not run by git.** `setup` marks both, and `check` refuses the setup when one is not.
- **The check passes while a hook lets things through.** The live check commits a bad message and a British spelling, and both must be refused.
- **The rest of the repository after `ajv` moves.** The build, the lint, both type checks and all 963 tests passed.
- **A pull request's messages in CI.** The check reads history, so the job keeps `fetch-depth: 0`, pinned by a test in Task 2.

### Task 1: American spelling in the old documents

**Implements:** SPELL-3, DONE-2a, REL-1

**Test:** `test "$(git diff --word-diff=porcelain "$(git merge-base origin/main HEAD)" -- docs ':!docs/specs/2026-12-26-move-to-commit-config-2-design.md' ':!docs/plans/2026-12-26-move-to-commit-config-2.md' | grep -c '^-[^-]')" = 35`

**Files:**
- Modify: `docs/migrations/2026-08-28-v6-relative-imports.md`, `docs/plans/2026-07-02-biome-compat-preset.md`, `docs/plans/2026-07-07-architectural-boundaries.md`, `docs/plans/2026-07-09-workspace-boundaries.md`, `docs/plans/2026-07-14-zod-schema-rules.md`, `docs/plans/2026-07-20-with-html-preset.md`, `docs/plans/2026-11-08-rule-docs.md`, `docs/plans/2026-11-08-typed-overrides.md`, `docs/plans/2026-12-05-docs-site.md`, `docs/plans/2026-12-08-boundaries-resolver-default.md`, `docs/plans/2026-12-11-biome-eslint-clash-check.md`, `docs/research/2026-08-31-perfectionist-union-comment-orphaning.md`, `docs/specs/2026-11-08-antfu-rules-and-rule-docs-design.md`, `docs/specs/2026-11-09-brand-assets-design.md`, `docs/specs/2026-12-05-docs-site-design.md`, `docs/specs/2026-12-08-boundaries-resolver-default-design.md`, `docs/superpowers/plans/2026-07-17-folder-rule-factory.md`, `docs/superpowers/specs/2026-07-17-folder-rule-factory-design.md`

**Interfaces:**
- Consumes: nothing.
- Produces: documents with none of the British spellings SPELL-3 covers, which Task 2's check needs.

- [ ] **Step 1: See the count fail**

Run the Test line above.

Expected: a non-zero exit, since no document has changed yet.

- [ ] **Step 2: Correct the 35 places**

```md edit path=docs/migrations/2026-08-28-v6-relative-imports.md
<<<<<<< find
importing its own neighbour gets a specifier that is long for no reason:
=======
importing its own neighbor gets a specifier that is long for no reason:
>>>>>>> replace
```

```md edit path=docs/plans/2026-07-02-biome-compat-preset.md
<<<<<<< find
// tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
=======
// tseslint.config() is deprecated in favor of ESLint core's defineConfig(), but
>>>>>>> replace
```

```md edit path=docs/plans/2026-07-07-architectural-boundaries.md
<<<<<<< find
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
=======
  // tseslint.config() is deprecated in favor of ESLint core's defineConfig(), but
>>>>>>> replace
```

```md edit path=docs/plans/2026-07-09-workspace-boundaries.md
<<<<<<< find
  // tseslint.config() is deprecated in favour of defineConfig(); runtime identical (see boundaries-block.ts).
=======
  // tseslint.config() is deprecated in favor of defineConfig(); runtime identical (see boundaries-block.ts).
>>>>>>> replace
```

```md edit path=docs/plans/2026-07-14-zod-schema-rules.md
<<<<<<< find
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
=======
  // tseslint.config() is deprecated in favor of ESLint core's defineConfig(), but
>>>>>>> replace
```

```md edit path=docs/plans/2026-07-20-with-html-preset.md
<<<<<<< find
  // tseslint.config() is deprecated in favour of defineConfig(); runtime identical
=======
  // tseslint.config() is deprecated in favor of defineConfig(); runtime identical
>>>>>>> replace
```

```md edit path=docs/plans/2026-11-08-rule-docs.md
<<<<<<< find
  each affected doc, so DOC-3 loses nothing and the docs say when behaviour changed (the spec's Risks
=======
  each affected doc, so DOC-3 loses nothing and the docs say when behavior changed (the spec's Risks
>>>>>>> replace
<<<<<<< find
behaviour.
=======
behavior.
>>>>>>> replace
<<<<<<< find
neighbour ends up with a specifier like
=======
neighbor ends up with a specifier like
>>>>>>> replace
<<<<<<< find
`testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honours it for `.vue` as the
=======
`testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honors it for `.vue` as the
>>>>>>> replace
<<<<<<< find
files, add their glob to `testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honours it for
=======
files, add their glob to `testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honors it for
>>>>>>> replace
<<<<<<< find
and works down, so a file importing its own neighbour ends up with a specifier
=======
and works down, so a file importing its own neighbor ends up with a specifier
>>>>>>> replace
```

```md edit path=docs/plans/2026-11-08-typed-overrides.md
<<<<<<< find
- No runtime behaviour changes (TYP-5): only types, a dev dependency, a script, CI and docs.
=======
- No runtime behavior changes (TYP-5): only types, a dev dependency, a script, CI and docs.
>>>>>>> replace
<<<<<<< find
  `check:dist`, because it needs `dist`. It compares with line endings normalised, so a Windows checkout
=======
  `check:dist`, because it needs `dist`. It compares with line endings normalized, so a Windows checkout
>>>>>>> replace
<<<<<<< find
  /** The committed file, with CRLF line endings normalised so a Windows checkout compares equal. */
=======
  /** The committed file, with CRLF line endings normalized so a Windows checkout compares equal. */
>>>>>>> replace
```

```md edit path=docs/plans/2026-12-05-docs-site.md
<<<<<<< find
  `contents: read`, `pages: write`, `id-token: write` and a non-cancelling concurrency group (CI-2 to
=======
  `contents: read`, `pages: write`, `id-token: write` and a non-canceling concurrency group (CI-2 to
>>>>>>> replace
<<<<<<< find
files, add their glob to `testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honours it for
=======
files, add their glob to `testFiles.globs` (e.g. `['**/__tests__/**/*.vue']`); `withVue` honors it for
>>>>>>> replace
```

```md edit path=docs/plans/2026-12-08-boundaries-resolver-default.md
<<<<<<< find
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
=======
  // tseslint.config() is deprecated in favor of ESLint core's defineConfig(), but
>>>>>>> replace
```

```md edit path=docs/plans/2026-12-11-biome-eslint-clash-check.md
<<<<<<< find
 * Formats a labelled total for display.
=======
 * Formats a labeled total for display.
>>>>>>> replace
```

```md edit path=docs/research/2026-08-31-perfectionist-union-comment-orphaning.md
<<<<<<< find
is insufficient, because alphabetising keys *within* a member can move a non-discriminant key to the front
=======
is insufficient, because alphabetizing keys *within* a member can move a non-discriminant key to the front
>>>>>>> replace
```

```md edit path=docs/specs/2026-11-08-antfu-rules-and-rule-docs-design.md
<<<<<<< find
  existing consumers in a release labelled minor.
=======
  existing consumers in a release labeled minor.
>>>>>>> replace
<<<<<<< find
- **DOC-4** Each rule doc states its own test-file behaviour (off in test files, or still on, and for
=======
- **DOC-4** Each rule doc states its own test-file behavior (off in test files, or still on, and for
>>>>>>> replace
<<<<<<< find
- **DOC-8a** The presets, severity and test-file behaviour appear in both a rule's doc (DOC-2, DOC-4)
=======
- **DOC-8a** The presets, severity and test-file behavior appear in both a rule's doc (DOC-2, DOC-4)
>>>>>>> replace
<<<<<<< find
  call: our rules share one style, we control the behaviour, and there is no dependency to drift.
=======
  call: our rules share one style, we control the behavior, and there is no dependency to drift.
>>>>>>> replace
<<<<<<< find
- **TYP-5** No runtime behaviour changes, and the README's `overrides` section says what the types
=======
- **TYP-5** No runtime behavior changes, and the README's `overrides` section says what the types
>>>>>>> replace
<<<<<<< find
  owner in favour of a major, on by default. On-by-default as a minor can break consumers' lint
=======
  owner in favor of a major, on by default. On-by-default as a minor can break consumers' lint
>>>>>>> replace
<<<<<<< find
  docs say "new in vX" where behaviour changed, as the README's notes do today.
=======
  docs say "new in vX" where behavior changed, as the README's notes do today.
>>>>>>> replace
<<<<<<< find
  modes (IGN-10), and why IGN-9 documents the behaviour.
=======
  modes (IGN-10), and why IGN-9 documents the behavior.
>>>>>>> replace
<<<<<<< find
`includeIgnoreFile` in `@eslint/compat` 2.x is deprecated in favour of the one in
=======
`includeIgnoreFile` in `@eslint/compat` 2.x is deprecated in favor of the one in
>>>>>>> replace
```

```md edit path=docs/specs/2026-11-09-brand-assets-design.md
<<<<<<< find
- **PAL-4** The family palette gains a glass tint for dark grounds, a solid dark grey-green chosen to look like glass
=======
- **PAL-4** The family palette gains a glass tint for dark grounds, a solid dark gray-green chosen to look like glass
>>>>>>> replace
```

```md edit path=docs/specs/2026-12-05-docs-site-design.md
<<<<<<< find
static documentation site with two sections, **Guide** and **Rules**, modelled loosely on (not copied
=======
static documentation site with two sections, **Guide** and **Rules**, modeled loosely on (not copied
>>>>>>> replace
```

```md edit path=docs/specs/2026-12-08-boundaries-resolver-default-design.md
<<<<<<< find
- A release labelled as a fix that goes out after strangers can install the package.
=======
- A release labeled as a fix that goes out after strangers can install the package.
>>>>>>> replace
```

```md edit path=docs/superpowers/plans/2026-07-17-folder-rule-factory.md
<<<<<<< find
factory parameterised on extension/folder/messageId/message/description.
=======
factory parameterized on extension/folder/messageId/message/description.
>>>>>>> replace
```

```md edit path=docs/superpowers/specs/2026-07-17-folder-rule-factory-design.md
<<<<<<< find
both rules today, parameterised on the option values:
=======
both rules today, parameterized on the option values:
>>>>>>> replace
<<<<<<< find
- No generalisation beyond the two current rules (YAGNI); the factory takes only the
=======
- No generalization beyond the two current rules (YAGNI); the factory takes only the
>>>>>>> replace
```

- [ ] **Step 3: See that only words changed**

```sh
git diff --word-diff --stat -- docs
git diff --word-diff -U0 -- docs | grep -o '\[-[^]]*-\]{+[^}]*+}' | sort | uniq -c
```

Expected: 18 files, and 35 pairs in all, each a British spelling and the American one of the same word.

- [ ] **Step 4: Commit**

```sh
git add docs
git commit -m "docs: use American spelling in older documents"
```

Expected: the commit is made, its message checked by today's hook.

### Task 2: The package's own hooks, settings and check

**Implements:** SETUP-1, SETUP-2, SETUP-3, SPELL-1, SPELL-2, SPELL-2a, SPELL-4, SPELL-5, CI-1, CI-2, REL-1, DONE-1

**Test:** `npm test -- __tests__/commit-check.test.ts`

**Files:**
- Create: `__tests__/commit-check.test.ts`, `commit-config.jsonc`, `cspell.config.mjs`, `.githooks/commit-msg`, `.githooks/pre-commit`, `.githooks/.gitattributes`
- Modify: `package.json`, `package-lock.json`, `.github/workflows/ci.yml`
- Delete: `.husky/commit-msg`, `.cspell/project-words.txt`, `cspell.json`, `commitlint.config.mjs`

**Interfaces:**
- Consumes: the corrected documents of Task 1.
- Produces: `npx --no-install dabay6-commit-config check`, which CI and the live check run, and the hooks in `.githooks/`.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/commit-check.test.ts
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

/** The CI workflow, as text. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');

/** The job that runs the check of `@dabay6/commit-config`, from its key to the next job's. */
const job = ci.slice(ci.indexOf('  commits:\n'), ci.indexOf('  bun-lint:\n'));

describe('CI checks the spelling and the commit messages', () => {
  test('with the one command of the package (CI-1)', () => {
    expect(job).toContain('      - run: npx --no-install dabay6-commit-config check\n');
  });

  test('with the whole history, which the check of the messages reads (CI-1)', () => {
    expect(job).toContain('          fetch-depth: 0\n');
  });

  test('in a job the required one waits for (CI-2)', () => {
    expect(ci).toMatch(/^ {4}needs: \[.*\bcommits\b.*\]$/mu);
  });
});
```

- [ ] **Step 2: Run it, and see it fail**

```sh
npm test -- __tests__/commit-check.test.ts
```

Expected: FAIL, 1 failed and 2 passed: the job still runs `dabay6-commit-check`. The other two hold what must not be lost.

- [ ] **Step 3: Move the dependencies and the scripts**

```json edit path=package.json
<<<<<<< find
    "spell": "cspell --no-progress",
=======
>>>>>>> replace
<<<<<<< find
    "prepare": "husky"
=======
    "prepare": "dabay6-commit-config hooks"
>>>>>>> replace
<<<<<<< find
    "@commitlint/cli": "21.3.0",
=======
>>>>>>> replace
<<<<<<< find
    "@dabay6/commit-config": "1.2.2",
=======
    "@dabay6/commit-config": "2.0.0",
>>>>>>> replace
<<<<<<< find
    "cspell": "10.7.0",
=======
>>>>>>> replace
<<<<<<< find
    "husky": "9.1.7",
=======
>>>>>>> replace
```

```json edit path=package-lock.json
<<<<<<< find
        "@commitlint/cli": "21.3.0",
=======
>>>>>>> replace
<<<<<<< find
        "@dabay6/commit-config": "1.2.2",
=======
        "@dabay6/commit-config": "2.0.0",
>>>>>>> replace
<<<<<<< find
        "cspell": "10.7.0",
=======
>>>>>>> replace
<<<<<<< find
        "husky": "9.1.7",
=======
>>>>>>> replace
<<<<<<< find
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/@dabay6/commit-config/-/commit-config-1.2.2.tgz",
      "integrity": "sha512-ChFZbqCc9GA1S6iQnA03DCNVoNIvW1bHcOaybspje08VxrQAACYdBB8hyDaKy7A5ZO1z7IxsxRiSTPai/KwZAQ==",
=======
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/@dabay6/commit-config/-/commit-config-2.0.0.tgz",
      "integrity": "sha512-BJCQwrYFmKXa6RrVsyA1t51J3uUpUpU/bCvkfy4hLnhM5CIKGQBWpTt7B2mHXydHzzIqjLZqMrbz5uJ2hydr+Q==",
>>>>>>> replace
<<<<<<< find
      "dependencies": {
        "@commitlint/config-conventional": "21.3.0",
=======
      "dependencies": {
        "@commitlint/cli": "21.3.0",
        "@commitlint/config-conventional": "21.3.0",
>>>>>>> replace
<<<<<<< find
        "@commitlint/config-conventional": "21.3.0",
        "cspell-lib": "10.7.0"
=======
        "@commitlint/config-conventional": "21.3.0",
        "@commitlint/format": "21.3.0",
        "ajv": "8.21.0",
        "cspell": "10.7.0",
        "cspell-lib": "10.7.0",
        "jsonc-parser": "3.3.1"
>>>>>>> replace
<<<<<<< find
        "dabay6-commit-check": "bin/dabay6-commit-check.mjs"
=======
        "dabay6-commit-config": "bin/dabay6-commit-config.mjs"
>>>>>>> replace
<<<<<<< find
      },
      "peerDependencies": {
        "@commitlint/cli": ">=21.2.0 <22"
=======
>>>>>>> replace
<<<<<<< find
      "version": "8.20.0",
      "resolved": "https://registry.npmjs.org/ajv/-/ajv-8.20.0.tgz",
      "integrity": "sha512-Thbli+OlOj+iMPYFBVBfJ3OmCAnaSyNn4M1vz9T6Gka5Jt9ba/HIR56joy65tY6kx/FCF5VXNB819Y7/GUrBGA==",
=======
      "version": "8.21.0",
      "resolved": "https://registry.npmjs.org/ajv/-/ajv-8.21.0.tgz",
      "integrity": "sha512-Eyl0v5TPG03C86vR1zCZ0FWzVkgnLBKhjRcw9UgatB4nKgQtjdyJkfz2ZZtELcr8Mi/8hYgaHs8dDN5vRkwgTA==",
>>>>>>> replace
<<<<<<< find
      "dependencies": {
        "fast-deep-equal": "^3.1.3",
=======
      "dependencies": {
        "fast-deep-equal": "^3.1.5",
>>>>>>> replace
<<<<<<< find
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/fast-deep-equal/-/fast-deep-equal-3.1.3.tgz",
      "integrity": "sha512-f3qQ9oQy9j2AhBe/H9VC91wLmKBCCU/gDOnKNAYG5hswO7BLKj09Hc5HYNz9cGI++xlpDCIgDaitVs03ATR84Q==",
=======
      "version": "3.1.5",
      "resolved": "https://registry.npmjs.org/fast-deep-equal/-/fast-deep-equal-3.1.5.tgz",
      "integrity": "sha512-FtbypQDYF6ec2oKHa0VSv9i/6OLyorn5YhL0q72e4VVu8Inec6UaCbRBhvEVluXXr6JO3Y/612ajh9VnS1N2wQ==",
>>>>>>> replace
<<<<<<< find
      }
    },
    "node_modules/husky": {
      "version": "9.1.7",
      "resolved": "https://registry.npmjs.org/husky/-/husky-9.1.7.tgz",
      "integrity": "sha512-5gs5ytaNjBrh5Ow3zrvdUUY+0VxIuWVL4i9irt6friV+BqdCfmV11CQTWMiBYWHbXhco+J1kHfTOUkePhCDvMA==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "husky": "bin.js"
      },
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "url": "https://github.com/sponsors/typicode"
=======
>>>>>>> replace
```

- [ ] **Step 4: Add the files `setup` writes**

```js path=cspell.config.mjs
// Written by @dabay6/commit-config, which replaces any change made here. Settings go in commit-config.jsonc.
import { cspellConfig } from '@dabay6/commit-config/cspell';

export default await cspellConfig(import.meta.dirname);
```

```sh path=.githooks/commit-msg
#!/bin/sh
# Written by @dabay6/commit-config, which replaces any change made here. Settings go in commit-config.jsonc.
check=node_modules/@dabay6/commit-config/bin/dabay6-commit-config.mjs

if ! command -v node >/dev/null 2>&1; then
  echo "Node is needed to check this commit: install Node, then commit again." >&2
  exit 1
fi

if [ ! -f "$check" ]; then
  echo "@dabay6/commit-config is not installed in this checkout: run \`npm ci\` in its root, then commit again." >&2
  exit 1
fi

exec node "$check" message "$1"
```

```sh path=.githooks/pre-commit
#!/bin/sh
# Written by @dabay6/commit-config, which replaces any change made here. Settings go in commit-config.jsonc.
check=node_modules/@dabay6/commit-config/bin/dabay6-commit-config.mjs

if ! command -v node >/dev/null 2>&1; then
  echo "Node is needed to check this commit: install Node, then commit again." >&2
  exit 1
fi

if [ ! -f "$check" ]; then
  echo "@dabay6/commit-config is not installed in this checkout: run \`npm ci\` in its root, then commit again." >&2
  exit 1
fi

exec node "$check" staged
```

```gitattributes path=.githooks/.gitattributes
# Written by @dabay6/commit-config, which replaces any change made here. Settings go in commit-config.jsonc.
commit-msg text eol=lf
pre-commit text eol=lf
```

- [ ] **Step 5: Add the settings**

```jsonc path=commit-config.jsonc
{
  "$schema": "./node_modules/@dabay6/commit-config/settings.schema.json",
  "words": [
    "aeiou",
    "affordances",
    "antislop",
    "artboard",
    "azat",
    "backlink",
    "biomejs",
    "codegraph",
    "combinators",
    "currentcolor",
    "dedents",
    "destructures",
    "dogfood",
    "dogfooded",
    "dogfooding",
    "dogfoods",
    "enoent",
    "eresolve",
    "evenodd",
    "fallowrc",
    "favicons",
    "footgun",
    "graphify",
    "hashtable",
    "htmx",
    "impls",
    "importability",
    "kitajs",
    "lastexitcode",
    "linecap",
    "linejoin",
    "matrixed",
    "metacharacter",
    "misconfig",
    "myscope",
    "neue",
    "nopaths",
    "notmatch",
    "npmjs",
    "pkgs",
    "prefresh",
    "prrt",
    "quasis",
    "realpath",
    "releaserc",
    "remel",
    "repotting",
    "rescoped",
    "segoe",
    "splittable",
    "subfolders",
    "tdata",
    "tfoo",
    "tsproject",
    "typechecks",
    "typegen",
    "unhoistable",
    "unlinted",
    "unshadowed",
    "unsuffixed",
    "upstreaming",
    "vitepress",
    "vtracer",
    "webawesome",
    "xlink"
  ],
  // Generated from other packages' rule options, so its words are theirs.
  "skip": ["src/types/rule-options.generated.ts"],
  "exceptions": [
    // Plans that quote the word list of their day, which held these.
    { "files": ["docs/plans/2026-11-09-brand-tooling.md"], "britishWords": ["generalises"] },
    {
      "files": ["docs/plans/2026-12-05-docs-site.md", "docs/plans/2026-12-05-go-public-npm.md"],
      "britishWords": ["generalises", "neighbour"]
    },
    // "Still lifes" is right.
    { "files": ["docs/specs/2026-11-09-brand-assets-design.md"], "words": ["lifes"] }
  ]
}
```

- [ ] **Step 6: Delete the old setup**

```sh edit delete path=.husky/commit-msg
```

```text edit delete path=.cspell/project-words.txt
```

```json edit delete path=cspell.json
```

```js edit delete path=commitlint.config.mjs
```

- [ ] **Step 7: Run the check in CI**

```yaml edit path=.github/workflows/ci.yml
<<<<<<< find
  # Every commit of a pull request, checked with @dabay6/commit-config. On a push the
  # command prints one line and passes, so this job is never skipped, which the
  # `ci` job below would count as a failure.
=======
  # The one check of @dabay6/commit-config: its setup here, the spelling of every
  # file, and each commit message of a pull request. On a push it checks all but the
  # messages, so this job is never skipped, which the `ci` job below would count as
  # a failure.
>>>>>>> replace
<<<<<<< find
    name: Commit messages
=======
    name: Spelling and commit messages
>>>>>>> replace
<<<<<<< find
      - run: npx --no-install dabay6-commit-check
=======
      - run: npx --no-install dabay6-commit-config check
>>>>>>> replace
```

- [ ] **Step 8: Install, and run setup**

```sh
npm ci
npx --no-install dabay6-commit-config setup
git status --short
```

Expected: `setup` prints no line starting with `Wrote`, stages the two hooks as executable, and leaves one thing to do: the required check on GitHub, which is CI-3. `git status` names only the files of this task.

- [ ] **Step 9: Run every check**

```sh
git add -A
npx --no-install dabay6-commit-config check
npm run build && npm run lint && npm run typecheck && npm run typecheck:dist && npm test
```

Expected: 0 setup problems and 0 spelling problems, then a clean build, lint and type checks, and the whole suite passing, with 3 tests more than before.

- [ ] **Step 10: Commit**

```sh
git commit -m "ci: check spelling and commits with commit-config 2.0.0"
```

Expected: the commit is made, through both new hooks.

### Task 3: Live check

**Implements:** CI-3, DONE-2, DONE-3

**Check:** In a fresh clone of the branch where `npm ci` has run: a commit with the message "Bad Message" is refused and names the rules it broke; a commit that stages a file holding a British spelling is refused and names the American one; and a good commit goes through. On the pull request, the CI job "Spelling and commit messages" passes, and so does `ci`. After the merge, the owner opens this repository's Settings on GitHub, then Rules, Rulesets, and adds a branch ruleset for the default branch that requires the status check `ci`; a pull request then says that `ci` is required. The pull request's description repeats that last step.
