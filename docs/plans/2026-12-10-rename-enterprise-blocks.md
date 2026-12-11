# Rename the enterprise config blocks and example scope: implementation plan

**Goal:** Name `withBase`'s two `enterprise/*` blocks `dabay6/*`, and use `acme` wherever the current docs and tests use `enterprise` as an example.

**Architecture:** Two string literals in `src/base.ts` change, so nothing else about the resolved config can. The tests that find those blocks by name change first. The docs follow in a commit of their own.

**Spec:** docs/specs/2026-12-10-rename-enterprise-blocks-design.md

**Implements:** BLK-*, DOC-*, REL-*

## Global constraints

- `enterprise/ignores` becomes `dabay6/ignores`, and `enterprise/base` becomes `dabay6/base`, with no alias (BLK-1).
- No rule, option, file pattern or block order changes: under `src/` the diff is the two names and comments (BLK-2).
- Dated documents under `docs/specs/`, `docs/plans/`, `docs/research/` and `docs/migrations/`, and released `CHANGELOG.md` entries, stay as they are.
- The commit's subject and the pull request's title are both `feat: rename enterprise/ignores and enterprise/base to the dabay6/ prefix` (REL-1, REL-2).

## Decisions made in this plan

Each is the session's call, on a point the spec leaves to the builder.

- **Two commits.** Task 1 is the `feat:` commit. Task 2 is a `docs:` commit, which release-please leaves out of the changelog.
- **Task 2's check is a search.** It has no behavior to test, so its check is that `enterprise` is gone from `src/`, `__tests__/` and `site/`, which is also the spec's check for a missed name.

- **One word is added to the spelling dictionary.** `src/base.ts` names `.releaserc`, which the spelling check rejects now that the file changes.

## Review focus

- **A consumer that finds a block by its old name.** The spec accepts this, so no test covers it.
- **A block renamed but moved or changed by accident.** `gitignore.test.ts` pins that `dabay6/gitignore` comes before `dabay6/ignores`. Nothing compares the whole config before and after; the diff is small enough to read.

### Task 1: Rename the two blocks

**Implements:** BLK-1, BLK-2, BLK-3, DOC-3, REL-1, REL-2

**Test:** `node_modules/.bin/vitest run __tests__/base.test.ts __tests__/gitignore.test.ts __tests__/import-path-rules-wiring.test.ts`

**Files:**

- Modify: `__tests__/base.test.ts`, `__tests__/gitignore.test.ts`, `__tests__/import-path-rules-wiring.test.ts`
- Modify: `src/base.ts`, `.cspell/dabay6.txt`

**Interfaces:**

- Consumes: nothing new.
- Produces: the block names `dabay6/ignores` and `dabay6/base` in what `withBase` returns.

- [ ] **Step 1: Write the failing tests**

`base.test.ts` also takes the new example import group (DOC-3), which passes before and after.

```ts edit path=__tests__/base.test.ts
<<<<<<< find
    expect(opts.groups).not.toContain('enterprise');
=======
    expect(opts.groups).not.toContain('acme');
>>>>>>> replace
<<<<<<< find
          { name: 'enterprise', patterns: ['^@enterprise/.+'], position: 'internal' },
=======
          { name: 'acme', patterns: ['^@acme/.+'], position: 'internal' },
>>>>>>> replace
<<<<<<< find
      { elementNamePattern: ['^@enterprise/.+'], groupName: 'enterprise', type: 'alphabetical' },
=======
      { elementNamePattern: ['^@acme/.+'], groupName: 'acme', type: 'alphabetical' },
>>>>>>> replace
<<<<<<< find
    expect(flat.indexOf('enterprise')).toBeGreaterThan(flat.indexOf('external'));
=======
    expect(flat.indexOf('acme')).toBeGreaterThan(flat.indexOf('external'));
>>>>>>> replace
<<<<<<< find
    const block = cfg.find((c) => { return c.name === 'enterprise/base' });
=======
    const block = cfg.find((c) => { return c.name === 'dabay6/base' });
>>>>>>> replace
```

```ts edit path=__tests__/gitignore.test.ts
<<<<<<< find
    expect(names.indexOf('dabay6/gitignore')).toBeLessThan(names.indexOf('enterprise/ignores'));
=======
    expect(names.indexOf('dabay6/gitignore')).toBeLessThan(names.indexOf('dabay6/ignores'));
>>>>>>> replace
```

```ts edit path=__tests__/import-path-rules-wiring.test.ts
<<<<<<< find
      return config.name === 'enterprise/base';
=======
      return config.name === 'dabay6/base';
>>>>>>> replace
```

- [ ] **Step 2: Run the tests and see them fail**

```bash
node_modules/.bin/vitest run __tests__/base.test.ts __tests__/gitignore.test.ts __tests__/import-path-rules-wiring.test.ts
```

Expected: FAIL, three tests, one in each file, because no block has the new name yet.

- [ ] **Step 3: Rename the blocks**

```ts edit path=src/base.ts
<<<<<<< find
      name: 'enterprise/ignores',
=======
      name: 'dabay6/ignores',
>>>>>>> replace
<<<<<<< find
      // enterprise/base overrides it with caller-configured groups.
=======
      // dabay6/base overrides it with caller-configured groups.
>>>>>>> replace
<<<<<<< find
      name: 'enterprise/base',
=======
      name: 'dabay6/base',
>>>>>>> replace
```

The spelling check covers every changed file, and `src/base.ts` already has a word it doesn't know, the file name `.releaserc`. This adds it to the dictionary.

```txt edit path=.cspell/dabay6.txt
<<<<<<< find
PRRT
=======
PRRT
releaserc
>>>>>>> replace
```

- [ ] **Step 4: Run the whole suite, the type check and the lint**

```bash
npm test && npm run typecheck && npm run lint
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add .cspell/dabay6.txt src/base.ts __tests__/base.test.ts __tests__/gitignore.test.ts __tests__/import-path-rules-wiring.test.ts
git commit -m "feat: rename enterprise/ignores and enterprise/base to the dabay6/ prefix"
```

Expected: the commit-message check passes: the subject is 67 characters after the type, and the limit is 72.

### Task 2: Update the docs and the JSDoc example

**Implements:** DOC-1, DOC-2, DOC-3

**Test:** `! grep -rni enterprise src __tests__ site`

**Files:**

- Modify: `site/guide/config-inspector.md`, `site/guide/gitignore.md`, `site/guide/index.md`, `site/guide/workspace.md`
- Modify: `src/types/with-workspace-options.type.ts`

**Interfaces:**

- Consumes: the block names from Task 1.
- Produces: nothing another task uses.

- [ ] **Step 1: See the search find the old name**

```bash
! grep -rni enterprise src __tests__ site
```

Expected: exits non-zero, listing lines in the five files above and no others.

- [ ] **Step 2: Update the docs**

```md edit path=site/guide/config-inspector.md
<<<<<<< find
(`enterprise/ignores`,
=======
(`dabay6/ignores`,
>>>>>>> replace
```

```md edit path=site/guide/gitignore.md
<<<<<<< find
(`enterprise/ignores`,
=======
(`dabay6/ignores`,
>>>>>>> replace
```

```md edit path=site/guide/index.md
<<<<<<< find
before an `enterprise` cluster, list `dabay6` before `enterprise`.
=======
before an `acme` cluster, list `dabay6` before `acme`.
>>>>>>> replace
```

```md edit path=site/guide/workspace.md
<<<<<<< find
    scope: '@enterprise',
=======
    scope: '@acme',
>>>>>>> replace
<<<<<<< find
(e.g. `'@enterprise'`)
=======
(e.g. `'@acme'`)
>>>>>>> replace
<<<<<<< find
like `@enterprise/ui` to be
=======
like `@acme/ui` to be
>>>>>>> replace
<<<<<<< find
maps `@enterprise/<pkg>` to
=======
maps `@acme/<pkg>` to
>>>>>>> replace
```

```ts edit path=src/types/with-workspace-options.type.ts
<<<<<<< find
(e.g. `'@enterprise'`)
=======
(e.g. `'@acme'`)
>>>>>>> replace
```

- [ ] **Step 3: See the search find nothing**

```bash
! grep -rni enterprise src __tests__ site
```

Expected: exits 0 and prints nothing.

- [ ] **Step 4: Commit**

```bash
git add site/guide/config-inspector.md site/guide/gitignore.md site/guide/index.md site/guide/workspace.md src/types/with-workspace-options.type.ts
git commit -m "docs: use the new block names and the acme example scope"
```

Expected: the commit-message check passes.
