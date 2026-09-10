# withHtml Preset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an opt-in `withHtml` preset to `@dabay6/eslint-config` that lints plain `.html` templates (htmx UIs) with the dabay6 attribute conventions plus fragment-safe HTML correctness.

**Architecture:** A standalone flat-config factory built on `@html-eslint/eslint-plugin`, scoped to `**/*.html`, spread alongside a JS/TS preset. Rules are hand-listed (recommended-safe correctness + dabay6 stylistic) under the `html/*` prefix; the three document-structure rules are omitted (off) by default and re-enabled only for a caller-supplied `pageFiles` glob.

**Tech Stack:** TypeScript, `typescript-eslint` (`tseslint.config`), `@html-eslint/eslint-plugin@^0.64.0`, ESLint 10, vitest.

## Global Constraints

- **ESLint peer:** `>=10 <11`. `@html-eslint/eslint-plugin@^0.64.0` peer is `>=8.0.0 || ^10.0.0-0` (compatible).
- **Plugin wiring (official ESLint-10 form):** import default as `html`; register `plugins: { html }`; set `language: 'html/html'`; rules use the `html/*` prefix.
- **Fragment-safety:** `html/require-doctype`, `html/require-lang`, `html/require-title` must be OFF by default (omitted from the base rule set) so htmx partials lint clean.
- **Template-literal surface:** an opt-in `templateFiles` glob applies a *reduced* rule set to `.ts` files (no `language` — relies on the co-spread JS/TS preset's TS parser; the plugin detects `` html`` `` templates). `require-li-container`, `indent`, `element-newline`, and the whitespace rules are excluded there; `attrs-newline` is included tentatively and dropped if the behavior fixture shows it's noisy.
- **File scope:** the `.html` blocks apply only to `['**/*.html']` (except the caller's `pageFiles` glob); the template block applies only to `templateFiles`.
- **Factory name:** `withHtml`. Option `pageFiles` defaults to `[]`.
- **Ownership rule:** `withHtml` owns its final `dabay6/overrides` block (last-wins), consistent with the other factories.
- **Deprecation shim:** `tseslint.config()` is used repo-wide despite its deprecation; prefix each call with `// eslint-disable-next-line @typescript-eslint/no-deprecated` exactly as `base.ts`/`ink.ts` do.

---

### Task 1: Add the `@html-eslint` dependency

**Files:**
- Modify: `package.json` (dependencies)
- Modify: `package-lock.json` (generated)

- [ ] **Step 1: Add the dependency**

Add to `dependencies` in `package.json`, keeping the block alphabetically sorted (it sits after `eslint-import-resolver-typescript`... insert in correct alpha position — `@html-eslint/eslint-plugin` sorts under the scoped `@` group with the other `@`-scoped deps, before `eslint-import-resolver-typescript`):

```json
    "@html-eslint/eslint-plugin": "^0.64.0",
```

- [ ] **Step 2: Install**

Run: `npm install`
Expected: lockfile updates; `@html-eslint/eslint-plugin` + its bundled `@html-eslint/*` sub-packages appear under `node_modules`.

- [ ] **Step 3: Verify the plugin loads and inspect its shape**

Run: `node -e "import('@html-eslint/eslint-plugin').then(m => console.log('rules:', Object.keys(m.default.rules).length, 'configs:', Object.keys(m.default.configs)))"`
Expected: prints a rule count (>60) and config names including `flat/recommended`. This confirms the default export exposes `.rules` and `.configs` as assumed.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "build: add @html-eslint/eslint-plugin dependency"
```

---

### Task 2: `WithHtmlOptions` type

**Files:**
- Create: `src/types/with-html-options.type.ts`

**Interfaces:**
- Produces: `WithHtmlOptions = { pageFiles?: string[]; templateFiles?: string[]; overrides?: Linter.RulesRecord }` — consumed by `src/html.ts` (Task 3) and re-exported from `src/index.ts` (Task 6).

- [ ] **Step 1: Write the type**

```ts
import type { Linter } from 'eslint';

/**
 * Options for {@link withHtml}.
 */
export type WithHtmlOptions = {
  /**
   * Globs of full-page HTML templates on which the document-structure rules
   * (`require-doctype`, `require-lang`, `require-title`) are re-enabled. Empty
   * by default so htmx fragments/partials lint clean everywhere.
   *
   * @defaultValue []
   */
  pageFiles?: string[];
  /**
   * Globs of `.ts` files linted for `` html`` `` template literals with the reduced
   * template rule set. Empty by default so the `.html`-only behavior is unchanged
   * for consumers that do not opt in.
   *
   * @defaultValue []
   */
  templateFiles?: string[];
  /**
   * Extra rules merged last (last-wins), scoped to `**\/*.html`.
   */
  overrides?: Linter.RulesRecord;
};
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: PASS (no references to the new type yet; file compiles).

- [ ] **Step 3: Commit**

```bash
git add src/types/with-html-options.type.ts
git commit -m "feat: add WithHtmlOptions type"
```

---

### Task 3: `withHtml` factory + config-shape unit tests

**Files:**
- Create: `src/html.ts`
- Test: `__tests__/html.test.ts`

**Interfaces:**
- Consumes: `WithHtmlOptions` (Task 2).
- Produces: `export const withHtml: (options?: WithHtmlOptions) => ReturnType<typeof tseslint.config>` — consumed by `src/index.ts` (Task 6). Emits a config block named `dabay6/html` (scope `**/*.html`), an optional `dabay6/html-pages` block, an optional `dabay6/html-templates` block (scope `templateFiles`), and an optional `dabay6/overrides` block.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import { withHtml } from '../src/html.ts';

/** Find a config block by its `name`. */
const block = (configs: ReturnType<typeof withHtml>, name: string) => {
  return configs.find((c) => {
    return (c as { name?: string }).name === name;
  }) as { name?: string; files?: string[]; rules?: Record<string, unknown> } | undefined;
};

describe('withHtml', () => {
  it('emits the dabay6/html block scoped to **/*.html with the dabay6 rule set', () => {
    const html = block(withHtml(), 'dabay6/html');

    expect(html).toBeDefined();
    expect(html?.files).toEqual(['**/*.html']);
    expect(html?.rules?.['html/sort-attrs']).toBe('error');
    expect(html?.rules?.['html/lowercase']).toBe('error');
    expect(html?.rules?.['html/quotes']).toEqual(['error', 'double']);
    expect(html?.rules?.['html/indent']).toEqual(['error', 2]);
    expect(html?.rules?.['html/attrs-newline']).toEqual(['error', { ifAttrsMoreThan: 1 }]);
    expect(html?.rules?.['html/require-button-type']).toBe('error');
  });

  it('omits the document-structure rules by default (fragment-safe)', () => {
    const html = block(withHtml(), 'dabay6/html');

    expect(html?.rules?.['html/require-doctype']).toBeUndefined();
    expect(html?.rules?.['html/require-lang']).toBeUndefined();
    expect(html?.rules?.['html/require-title']).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/html.test.ts`
Expected: FAIL — `Cannot find module '../src/html.ts'`.

- [ ] **Step 3: Write the factory**

```ts
import html from '@html-eslint/eslint-plugin';
import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import type { WithHtmlOptions } from './types/with-html-options.type.ts';

/** File globs the HTML config blocks apply to. */
const HTML_FILES = ['**/*.html'];

/** Document-structure rules — off by default (omitted); re-enabled per `pageFiles`. */
const DOCUMENT_RULES = ['html/require-doctype', 'html/require-lang', 'html/require-title'];

/**
 * The dabay6 HTML rule set: recommended-safe correctness plus the dabay6 stylistic
 * conventions (one attribute per line, alphabetical attrs, 2-space indent,
 * double quotes, lowercase). Fragment-safe — no document-structure rules.
 */
const HTML_RULES: Linter.RulesRecord = {
  'html/attrs-newline': ['error', { ifAttrsMoreThan: 1 }],
  'html/class-spacing': 'error',
  'html/element-newline': 'error',
  'html/indent': ['error', 2],
  'html/lowercase': 'error',
  'html/no-duplicate-attrs': 'error',
  'html/no-duplicate-id': 'error',
  'html/no-extra-spacing-tags': 'error',
  'html/no-extra-spacing-text': 'error',
  'html/no-invalid-entity': 'error',
  'html/no-multiple-empty-lines': 'error',
  'html/no-multiple-h1': 'error',
  'html/no-obsolete-attrs': 'error',
  'html/no-obsolete-tags': 'error',
  'html/no-target-blank': 'error',
  'html/no-trailing-spaces': 'error',
  'html/quotes': ['error', 'double'],
  'html/require-button-type': 'error',
  'html/require-closing-tags': 'error',
  'html/require-img-alt': 'error',
  'html/require-li-container': 'error',
  'html/sort-attrs': 'error',
  'html/use-baseline': 'error',
};

/**
 * Reduced rule set for `` html`` `` template literals: only rules that are
 * structure-independent and whitespace/indent-independent, so nested templates and
 * `${…}` interpolation don't cause false positives. Excludes `require-li-container`
 * (the `<li>`'s `<ul>` may live in a different template literal), `indent`,
 * `element-newline`, and the whitespace rules. `attrs-newline` is included
 * tentatively — the behavior fixture (Task 5) decides whether it stays.
 */
const TEMPLATE_HTML_RULES: Linter.RulesRecord = {
  'html/attrs-newline': ['error', { ifAttrsMoreThan: 1 }],
  'html/lowercase': 'error',
  'html/no-duplicate-attrs': 'error',
  'html/no-duplicate-id': 'error',
  'html/no-invalid-entity': 'error',
  'html/no-obsolete-attrs': 'error',
  'html/no-obsolete-tags': 'error',
  'html/no-target-blank': 'error',
  'html/quotes': ['error', 'double'],
  'html/require-button-type': 'error',
  'html/require-img-alt': 'error',
  'html/sort-attrs': 'error',
};

/**
 * Opt-in ESLint preset for HTML — plain `.html` templates and `` html`` `` template
 * literals (htmx UIs). Standalone — spread after a JS/TS preset.
 *
 * @param options - `pageFiles` (re-enable document rules), `templateFiles` (lint
 *   `` html`` `` templates in these `.ts` globs), and `overrides`.
 * @returns A typescript-eslint flat-config array.
 */
export const withHtml = ({ overrides, pageFiles = [], templateFiles = [] }: WithHtmlOptions = {}) => {
  // tseslint.config() is deprecated in favour of defineConfig(); runtime identical
  // (see base.ts). The `language`/`plugins` shape here is HTML-specific.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config(
    {
      files: HTML_FILES,
      language: 'html/html',
      name: 'dabay6/html',
      plugins: { html },
      rules: HTML_RULES,
    } as Parameters<typeof tseslint.config>[0],
    ...(pageFiles.length > 0
      ? [
          {
            files: pageFiles,
            name: 'dabay6/html-pages',
            rules: Object.fromEntries(
              DOCUMENT_RULES.map((rule) => {
                return [rule, 'error'] as const;
              })
            ),
          },
        ]
      : []),
    ...(templateFiles.length > 0
      ? [
          {
            files: templateFiles,
            name: 'dabay6/html-templates',
            plugins: { html },
            rules: TEMPLATE_HTML_RULES,
          } as Parameters<typeof tseslint.config>[0],
        ]
      : []),
    ...(overrides ? [{ files: HTML_FILES, name: 'dabay6/overrides', rules: overrides }] : [])
  );
};
```

Note on the `as Parameters<...>[0]` cast on the first block: the pinned
`@typescript-eslint/utils` FlatConfig type predates the ESLint `language` /
plugin-language fields, so `language: 'html/html'` and `plugins: { html }` (whose
plugin type is not `ESLint.Plugin`-shaped) trip the compiler. The cast is the same
escape hatch `react.ts` uses for `pluginTestingLibrary.configs[...] as FlatConfig.Config`.
If `npm run typecheck` still complains about `html`'s type, cast it: `plugins: { html: html as unknown as import('eslint').ESLint.Plugin }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/html.test.ts`
Expected: PASS (both tests).

- [ ] **Step 5: Typecheck**

Run: `npm run typecheck`
Expected: PASS. If it fails on the first block, apply the `plugins` cast from the note above.

- [ ] **Step 6: Commit**

```bash
git add src/html.ts __tests__/html.test.ts
git commit -m "feat: add withHtml preset with dabay6 HTML rule set"
```

---

### Task 4: `pageFiles` and `overrides` option behavior

**Files:**
- Modify: `__tests__/html.test.ts`

**Interfaces:**
- Consumes: `withHtml` (Task 3).

- [ ] **Step 1: Write the failing tests**

Append inside the `describe('withHtml', …)` block:

```ts
  it('re-enables document rules on the pageFiles glob only', () => {
    const configs = withHtml({ pageFiles: ['**/*.page.html'] });
    const pages = block(configs, 'dabay6/html-pages');

    expect(pages?.files).toEqual(['**/*.page.html']);
    expect(pages?.rules?.['html/require-doctype']).toBe('error');
    expect(pages?.rules?.['html/require-lang']).toBe('error');
    expect(pages?.rules?.['html/require-title']).toBe('error');
  });

  it('omits the pages block when pageFiles is empty (default)', () => {
    expect(block(withHtml(), 'dabay6/html-pages')).toBeUndefined();
  });

  it('emits the dabay6/html-templates block with the reduced set (no structural/whitespace/language)', () => {
    const templates = block(withHtml({ templateFiles: ['src/views/**/*.ts'] }), 'dabay6/html-templates');

    expect(templates?.files).toEqual(['src/views/**/*.ts']);
    expect(templates?.rules?.['html/sort-attrs']).toBe('error');
    expect(templates?.rules?.['html/require-button-type']).toBe('error');
    // excluded from the template surface
    expect(templates?.rules?.['html/require-li-container']).toBeUndefined();
    expect(templates?.rules?.['html/indent']).toBeUndefined();
    // no HTML language on the template block (TS parser handles the .ts file)
    expect((templates as { language?: string }).language).toBeUndefined();
  });

  it('omits the templates block when templateFiles is empty (default)', () => {
    expect(block(withHtml(), 'dabay6/html-templates')).toBeUndefined();
  });

  it('emits a final dabay6/overrides block scoped to html when overrides given', () => {
    const configs = withHtml({ overrides: { 'html/no-inline-styles': 'error' } });
    const ov = block(configs, 'dabay6/overrides');

    expect(ov?.files).toEqual(['**/*.html']);
    expect(ov?.rules?.['html/no-inline-styles']).toBe('error');
    expect(configs.at(-1)).toBe(ov);
  });
```

- [ ] **Step 2: Run to verify pass**

Run: `npx vitest run __tests__/html.test.ts`
Expected: PASS (the Task 3 implementation already satisfies these; if the overrides-is-last assertion fails, ensure the overrides block is pushed last in `withHtml`).

- [ ] **Step 3: Commit**

```bash
git add __tests__/html.test.ts
git commit -m "test: cover withHtml pageFiles and overrides options"
```

---

### Task 5: Behavior test — real ESLint over htmx fixtures

**Files:**
- Test: `__tests__/html-behavior.test.ts`

**Interfaces:**
- Consumes: `withHtml` (Task 3).

- [ ] **Step 1: Write the failing test**

```ts
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { withHtml } from '../src/html.ts';

/** Build an ESLint instance using only the withHtml config. */
const makeEslint = (options?: Parameters<typeof withHtml>[0]) => {
  return new ESLint({
    overrideConfigFile: true,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    overrideConfig: withHtml(options) as any,
  });
};

/** Lint one HTML string as a .html file; return its messages. */
const lint = async (eslint: ESLint, code: string) => {
  const [result] = await eslint.lintText(code, { filePath: 'fragment.html' });

  return result.messages;
};

describe('withHtml behavior', () => {
  it('lints a clean htmx fragment with no errors (fragment-safe, hx-* allowed)', async () => {
    const code = [
      '<div',
      '  class="card"',
      '  hx-get="/rows"',
      '  hx-on:click="doThing()"',
      '  id="rows"',
      '>',
      '  <button type="button">Load</button>',
      '</div>',
      '',
    ].join('\n');

    const messages = await lint(makeEslint(), code);

    expect(messages).toEqual([]);
  });

  it('flags multiple attributes on one line (attrs-newline)', async () => {
    const messages = await lint(makeEslint(), '<div id="a" class="b" hx-get="/x"></div>\n');

    expect(messages.some((m) => m.ruleId === 'html/attrs-newline')).toBe(true);
  });

  it('does not require a doctype on a fragment by default', async () => {
    const messages = await lint(makeEslint(), '<span>hi</span>\n');

    expect(messages.some((m) => m.ruleId === 'html/require-doctype')).toBe(false);
  });

  it('requires a doctype on a page template when pageFiles matches', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      overrideConfig: withHtml({ pageFiles: ['**/*.page.html'] }) as any,
    });
    const [result] = await eslint.lintText('<html><body>x</body></html>\n', {
      filePath: 'home.page.html',
    });

    expect(result.messages.some((m) => m.ruleId === 'html/require-doctype')).toBe(true);
  });

  it('lints html`` template literals via templateFiles without a require-li-container false positive', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      overrideConfig: withHtml({ templateFiles: ['**/*.ts'] }) as any,
    });
    // The taskList example, type-free so ESLint's default parser handles it; the
    // point is the nested html`` in .map() and the interpolated attr/children.
    const code = [
      'const taskList = (tasks) => html`',
      '  <ul id="task-list">',
      '    ${tasks.map((t) => html`',
      '      <li>',
      '        <a hx-get="/tasks/${t.id}" hx-target="#detail">${t.name}</a>',
      '        <p>${t.description}</p>',
      '      </li>`)}',
      '  </ul>`;',
      '',
    ].join('\n');
    const [result] = await eslint.lintText(code, { filePath: 'views/tasks.ts' });

    // The detached <li> lives in a different template literal from its <ul>;
    // require-li-container is excluded from the template surface, so it must NOT fire.
    expect(result.messages.some((m) => m.ruleId === 'html/require-li-container')).toBe(false);
    // No fatal parse error on the nested/interpolated template.
    expect(result.messages.some((m) => m.fatal)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails or reveals wiring gaps**

Run: `npx vitest run __tests__/html-behavior.test.ts`
Expected: FAIL initially only if wiring is off. The likely first failure surfaces the real `language`/prefix behavior. Debug against reality:
- If every message is a fatal parse error, the `language` is not being applied — confirm the first block sets `language: 'html/html'` and `plugins: { html }`.
- If `ruleId`s come back as `@html-eslint/*` instead of `html/*`, the plugin key must match the prefix — keep `plugins: { html }` so ids are `html/*`, and ensure `HTML_RULES` keys are `html/*` (they are).
- If the "clean fragment" test reports a real rule violation, adjust the fixture to satisfy the rule (e.g. attribute order for `sort-attrs`: the default priority is `id`,`type`,`class`,`style` then alphabetical — reorder the fixture accordingly) — do **not** weaken a rule to fit the fixture.

- [ ] **Step 3: Make the fixtures/config consistent until green**

Iterate the fixture ordering/wiring per Step 2's guidance. The clean-fragment fixture MUST satisfy `sort-attrs` (priority `id`,`type`,`class`,`style` then alphabetical → `class` before `hx-*` before `id`? No: `id` and `class` are priority, so order is `id`, `class`, then alphabetical `hx-get`, `hx-on:click`). Update the fixture to the correct sorted order so it lints clean.

**`attrs-newline` decision for the template surface:** inspect the messages the
template-literal fixture produces for `html/attrs-newline`. If the rule reports
sane, fixable one-attribute-per-line diagnostics on the interpolated `<a hx-get=…
hx-target=…>` inside the nested template, keep `html/attrs-newline` in
`TEMPLATE_HTML_RULES`. If it produces incorrect spans or unfixable noise because of
the literal's base indentation, **remove `html/attrs-newline` from
`TEMPLATE_HTML_RULES`** (leaving it on the `.html` surface only) and update the
`__tests__/html.test.ts` template assertion accordingly (assert it's `undefined` on
the templates block). Record the outcome in the commit message.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run __tests__/html-behavior.test.ts`
Expected: PASS (all four).

- [ ] **Step 5: Commit**

```bash
git add __tests__/html-behavior.test.ts src/html.ts
git commit -m "test: prove withHtml lints htmx fragments and pages correctly"
```

---

### Task 6: Integrate into the plugin exports

**Files:**
- Modify: `src/index.ts`
- Modify: `src/types/dabay6-plugin.type.ts`
- Test: `__tests__/index.test.ts`

**Interfaces:**
- Consumes: `withHtml`, `WithHtmlOptions` (Tasks 2–3).
- Produces: `configs.html` getter; named exports `withHtml`, `WithHtmlOptions`.

- [ ] **Step 1: Write the failing test**

Append to `__tests__/index.test.ts` (match the existing getter-test style for `configs.react`/`configs.ink`):

```ts
  it('exposes a configs.html getter returning a fresh withHtml array', async () => {
    const plugin = (await import('../src/index.ts')).default;
    const first = plugin.configs.html;

    expect(Array.isArray(first)).toBe(true);
    expect(first.some((c) => (c as { name?: string }).name === 'dabay6/html')).toBe(true);
    expect(plugin.configs.html).not.toBe(first); // fresh per access
  });
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run __tests__/index.test.ts`
Expected: FAIL — `configs.html` is undefined.

- [ ] **Step 3: Wire the exports**

In `src/index.ts`:
- Add import: `import { withHtml } from './html.ts';`
- Add to the exports (alphabetical among the `export { withX }` lines): `export { withHtml } from './html.ts';`
- Add the type export: `export type { WithHtmlOptions } from './types/with-html-options.type.ts';`
- Add the getter to the `configs` const (alphabetical, after `disableUnsafe`, before `ink`):

```ts
  /** Opt-in: lints plain `.html` templates (htmx) with dabay6 attribute + correctness rules. */
  get html() {
    return withHtml();
  },
```

In `src/types/dabay6-plugin.type.ts`, add the matching member to the `configs` shape (mirror the `ink` member), typed as `ReturnType<typeof withHtml>`:

```ts
    /** Opt-in: lints plain `.html` templates (htmx) with dabay6 attribute + correctness rules. */
    html: ReturnType<typeof import('../html.ts').withHtml>;
```

- [ ] **Step 4: Run to verify pass + typecheck**

Run: `npx vitest run __tests__/index.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/index.ts src/types/dabay6-plugin.type.ts __tests__/index.test.ts
git commit -m "feat: export withHtml and configs.html from the plugin"
```

---

### Task 7: Documentation

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document the preset**

Add `withHtml` / `dabay6.configs.html` to the presets table and add a short usage section, matching the existing preset entries. Content to include:
- One-line table row: `dabay6.configs.html` — "Opt-in: lints plain `.html` templates (htmx) — attribute order/formatting + fragment-safe HTML correctness."
- Usage snippet:

````markdown
### `withHtml` (opt-in, HTML/htmx)

Lints plain `.html` templates. Standalone — spread after your JS/TS preset:

```ts
import dabay6, { withHtml } from '@dabay6/eslint-config';

export default [
  ...dabay6.configs.react,
  ...withHtml(),
];
```

Fragment-safe by default: the document-structure rules (`require-doctype`,
`require-lang`, `require-title`) are off so htmx partials lint clean. Enable them
on full-page templates via `pageFiles`:

```ts
...withHtml({ pageFiles: ['**/*.page.html'] }),
```

To also lint HTML inside `` html`` `` tagged templates in `.ts` files, pass
`templateFiles` (a reduced, structure-safe rule set applies there):

```ts
...withHtml({ templateFiles: ['src/views/**/*.ts'] }),
```

`overrides` merges last (scoped to `**/*.html`). `@html-eslint` owns HTML
formatting on both surfaces — Biome does not touch `.html` or template-literal HTML.
````

- [ ] **Step 2: Lint the repo (dogfood) and run the full suite**

Run: `npm run build && npm run lint && npm test`
Expected: PASS. (`lint` runs biome + eslint over the repo; `test` runs all vitest files including the two new ones.)

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: document the withHtml preset"
```

---

## Self-Review

**Spec coverage:**
- Standalone opt-in preset scoped to `**/*.html` → Task 3. ✓
- Recommended-safe correctness + dabay6 stylistic, 3 doc rules off by default → Task 3 `HTML_RULES` + omission. ✓
- `pageFiles` (default `[]`) re-enables doc rules → Tasks 3–4. ✓
- `templateFiles` (default `[]`) applies the reduced set to `` html`` `` in `.ts`, with `require-li-container`/`indent`/`language` excluded → Tasks 3–4 (unit), Task 5 (behavior vs the `taskList` example). ✓
- `attrs-newline` validated on the template surface (kept or dropped) → Task 5 Step 3. ✓
- `overrides` last-wins → Tasks 3–4. ✓
- `configs.html` getter + exports + `Dabay6Plugin` type → Task 6. ✓
- htmx `hx-*`/`hx-on:` accommodations proven → Task 5 behavior fixture. ✓
- `@html-eslint` owns HTML formatting; ESLint 10 compat; template literals deferred → recorded in spec; README note (Task 7). ✓
- Dependency added → Task 1. ✓

**Placeholder scan:** none — every code/step is concrete. The Task 5 "iterate until green" steps are TDD debugging guidance with specific failure→fix mappings, not placeholders.

**Type consistency:** `withHtml(options?: WithHtmlOptions)`; block names `dabay6/html`, `dabay6/html-pages`, `dabay6/overrides`; rule prefix `html/*`; `pageFiles`/`overrides` names consistent across Tasks 2–7. `configs.html` getter type `ReturnType<typeof withHtml>` matches the factory.

**Known implementation risks (surfaced, not hidden):**
- The `language`/`plugins` fields may need a cast against the pinned FlatConfig types (Task 3 note).
- Rule-id prefix is empirically confirmed in Task 5; keep `plugins: { html }` ⇒ `html/*`.
- `sort-attrs` default priority affects the clean-fragment fixture's attribute order (Task 5 Step 3).
