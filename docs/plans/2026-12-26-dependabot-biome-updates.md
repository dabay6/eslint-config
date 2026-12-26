# Dependabot updates for biome-config and Biome: implementation plan

**Goal:** Dependabot opens one pull request here when `@dabay6/biome-config` or `@biomejs/biome` has a new version, and CI's result on it comes from how the versions behave.

**Architecture:** A new `.github/dependabot.yml` covers the two packages and nothing else, held by a test that reads it as text, as `__tests__/publish-workflows.test.ts` does for the workflows. The two places outside `package.json` and `package-lock.json` that name a version of the pair, `biome.json` and `__tests__/publish-lockfile.test.ts`, stop naming one. Nothing in the published package changes.

**Spec:** docs/specs/2026-12-26-dependabot-biome-updates-design.md

**Implements:** BOT-1 to BOT-5, BOT-1a, PIN-1, PIN-2

## Global constraints

- "The pair" is `@biomejs/biome` and `@dabay6/biome-config`. Dependabot covers no other dependency, and not the GitHub Actions.
- Dependabot checks weekly, and keeps its default 3 days' wait after a release: the file has no `cooldown`.
- Nothing merges by itself (BOT-4): no task adds a workflow or a setting that merges, and none exists today.
- This work doesn't move the pair: `package.json` and `package-lock.json` stay as they are.
- No commit here is a `fix` or a `feat`, since nothing in the published package changes.

## Decisions

- **The version numbers go first, Dependabot second** (my call), so the branch never has a config whose pull requests must fail.
- **The group is named `biome`** (my call), as in biome-config's `renovate.json`. A pull request with both packages is titled after it.
- **The commit prefix includes the scope** (my call), as in commit-config, which gives `chore(deps-dev): …`.
- **The config's test reads it as text** (my call), as the workflow tests do. Parsing it would need a YAML package as a new devDependency, for one file.
- **The lock file test reads the one entry it is about** (my call), `node_modules/@dabay6/biome-config`, and checks where it resolves from. The check that nothing resolves from GitHub Packages stays, in a test of its own.
- **BOT-4 has no test** (my call): it asks for something not to exist, and a test could only look for the few ways of merging it already knows.

## Review focus

- **biome-config missing from the lock file, or resolved from another registry.** The lock file test must still fail. Tried on 2026-12-26 in a throwaway copy, with the entry removed and with its host changed: it failed both times.
- **The newest pair.** The spec says the first pull request may be red. Tried on 2026-12-26 in a throwaway copy with biome-config 1.4.0 and Biome 2.6.12: the clash test, `biome check .` and this plan's tests pass.
- **A mistake in the config that only GitHub sees.** The tests hold the text, not what GitHub makes of it. The file was checked against the public JSON schema for Dependabot configs (schemastore.org), and the live check covers the rest.
- **A package added to `allow` by hand later.** Pinned by the test "proposes the pair and nothing else".

### Task 1: No version of the pair outside package.json and the lock file

**Implements:** PIN-1, PIN-2

**Test:** `npm test -- __tests__/biome-schema.test.ts __tests__/publish-lockfile.test.ts`

**Files:**
- Create: `__tests__/biome-schema.test.ts`
- Modify: `__tests__/publish-lockfile.test.ts`, `biome.json`

**Interfaces:**
- Consumes: `configuration_schema.json`, which `@biomejs/biome` ships at its package root; `package-lock.json`.
- Produces: nothing other tasks use.

- [ ] **Step 1: Write the failing test**

The schema test fails until step 3. The lock file tests pass before and after: they stop a later version from failing, which today's lock file can't show.

```ts path=__tests__/biome-schema.test.ts
import fs from 'node:fs';
import { expect, test } from 'vitest';

test('biome.json takes its schema from the installed Biome, so an update leaves nothing to edit (PIN-1)', () => {
  const { $schema: schema } = JSON.parse(fs.readFileSync('biome.json', 'utf8')) as { $schema: string };

  expect(schema).toBe('./node_modules/@biomejs/biome/configuration_schema.json');
  expect(fs.existsSync(schema)).toBe(true);
});
```

```ts path=__tests__/publish-lockfile.test.ts
import fs from 'node:fs';
import { expect, test } from 'vitest';

test('the lock file resolves nothing from GitHub Packages (PKG-5)', () => {
  const lock = fs.readFileSync('package-lock.json', 'utf8');

  expect(lock).not.toContain('npm.pkg.github.com');
});

test('the lock file resolves biome-config from npmjs, whatever its version (PKG-5, PIN-2)', () => {
  const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')) as {
    packages: Record<string, { resolved?: string } | undefined>;
  };

  expect(lock.packages['node_modules/@dabay6/biome-config']?.resolved).toMatch(
    /^https:\/\/registry\.npmjs\.org\/@dabay6\/biome-config\/-\/biome-config-/
  );
});
```

- [ ] **Step 2: Run it to see it fail**

```sh
npm test -- __tests__/biome-schema.test.ts __tests__/publish-lockfile.test.ts
```

Expected: 1 failed, 2 passed. `biome.json takes its schema from the installed Biome` fails, naming `https://biomejs.dev/schemas/2.5.4/schema.json`.

- [ ] **Step 3: Point biome.json at the installed schema**

```json edit path=biome.json
<<<<<<< find
  "$schema": "https://biomejs.dev/schemas/2.5.4/schema.json",
=======
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
>>>>>>> replace
```

- [ ] **Step 4: Run the tests and Biome**

```sh
npm test -- __tests__/biome-schema.test.ts __tests__/publish-lockfile.test.ts && npx biome check .
```

Expected: 3 passed, and Biome reports no problems.

- [ ] **Step 5: Commit**

```sh
git add __tests__/biome-schema.test.ts __tests__/publish-lockfile.test.ts biome.json
git commit -m "test: stop naming biome versions outside the manifest"
```

### Task 2: Dependabot moves the pair

**Implements:** BOT-1 to BOT-5, BOT-1a

**Test:** `npm test -- __tests__/dependabot.test.ts`

**Files:**
- Create: `__tests__/dependabot.test.ts`, `.github/dependabot.yml`

**Interfaces:**
- Consumes: Task 1, without which every biome-config update fails the lock file test.
- Produces: `.github/dependabot.yml`, which GitHub reads from `main`.

- [ ] **Step 1: Write the failing test**

```ts path=__tests__/dependabot.test.ts
import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

/** The Dependabot config, as text. */
const config = fs.readFileSync('.github/dependabot.yml', 'utf8');

/** The two packages Dependabot moves, as the config's lists name them. */
const PAIR = ['"@biomejs/biome"', '"@dabay6/biome-config"'];

describe('Dependabot keeps biome-config and Biome up to date', () => {
  test('checks the root package once a week (BOT-1)', () => {
    expect(config.match(/package-ecosystem:/g)).toHaveLength(1);
    expect(config).toContain('  - package-ecosystem: npm\n    directory: /\n    schedule:\n      interval: weekly\n');
  });

  test('proposes the pair and nothing else (BOT-1)', () => {
    const allow = config.slice(config.indexOf('    allow:\n'), config.indexOf('    ignore:\n'));
    const names = [...allow.matchAll(/dependency-name: (?<name>.+)/g)].map((match) => {
      return match.groups?.name;
    });

    expect(names).toEqual(PAIR);
  });

  test('never proposes a new Biome major (BOT-1a)', () => {
    expect(config).toContain(
      '    ignore:\n      - dependency-name: "@biomejs/biome"\n        update-types: ["version-update:semver-major"]\n'
    );
  });

  test('moves the pair in one pull request (BOT-2)', () => {
    const patterns = PAIR.map((name) => {
      return `          - ${name}\n`;
    }).join('');

    expect(config).toContain(`    groups:\n      biome:\n        patterns:\n${patterns}`);
  });

  test('commits as a chore, which publishes no release (BOT-3)', () => {
    expect(config).toContain('    commit-message:\n      prefix: chore\n');
  });

  test('keeps the exact pins (BOT-5)', () => {
    expect(config).toContain('    versioning-strategy: increase\n');
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```sh
npm test -- __tests__/dependabot.test.ts
```

Expected: FAIL, since `.github/dependabot.yml` does not exist.

- [ ] **Step 3: Write the config**

```yaml path=.github/dependabot.yml
# One pull request a week when biome-config or Biome has a new version, so the clash test
# (__tests__/biome-clash.test.ts) runs on it. CI decides whether it can merge; none merges by itself. Every other
# dependency moves by hand until a test shows which rules an update changes.
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    allow:
      - dependency-name: "@biomejs/biome"
      - dependency-name: "@dabay6/biome-config"
    # biome-config accepts one Biome major. A new one starts there, by hand, and must not hold up updates here.
    ignore:
      - dependency-name: "@biomejs/biome"
        update-types: ["version-update:semver-major"]
    # biome-config accepts only some Biome versions, so the two may have to move together.
    groups:
      biome:
        patterns:
          - "@biomejs/biome"
          - "@dabay6/biome-config"
    # Both stay pinned to an exact version; the default may write a range.
    versioning-strategy: increase
    # release-please publishes nothing for a chore.
    commit-message:
      prefix: chore
      include: scope
```

- [ ] **Step 4: Run every check**

```sh
npm test -- __tests__/dependabot.test.ts && npm run build && npm run lint && npm run typecheck && npm test
```

Expected: 6 passed for the config, then a clean build, lint and type check, and the whole suite passing.

- [ ] **Step 5: Commit**

```sh
git add __tests__/dependabot.test.ts .github/dependabot.yml
git commit -m "ci: propose biome and biome-config updates with dependabot"
```

### Task 3: Live check

**Implements:** BOT-1, BOT-2, BOT-3, PIN-1, PIN-2

**Check:** Before the merge, in a throwaway copy of the branch: move the pair to the newest versions, as Dependabot will, and see the clash test, the lint and the two tests of Task 1 pass with no other file edited; and check `.github/dependabot.yml` against the public schema for Dependabot configs. Dependabot itself runs only from `main`, so the rest is the owner's, after the merge: on GitHub, under Insights, Dependency graph, the Dependabot tab lists the root `package.json` with no error, and a pull request appears whose title starts with `chore(deps-dev)`, which changes only `package.json` and `package-lock.json`, moves both packages, and has CI's result on it.
