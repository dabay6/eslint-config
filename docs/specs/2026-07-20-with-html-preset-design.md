# `withHtml` preset — design

- **Date:** 2026-07-20
- **Repo:** `dabay6/eslint-config`
- **Driver:** an upcoming htmx-based UI that authors HTML two ways — standalone
  `.html` templates *and* `html\`\`` tagged-template functions in `.ts` (server-side
  rendering, e.g. `@kitajs/html`-style, returning `Raw`) — and wants shared lint
  rules: the HTML analogue of the conventions `withReact` enforces on JSX (one
  attribute per line, alphabetical attributes, 2-space indent, double quotes).
- **Status:** proposed — pending review.

## Problem

The htmx UI is authored as HTML, not JSX, in **two surfaces**:

1. Standalone `.html` files (pages and htmx fragments/partials).
2. `html\`\`` tagged template literals inside `.ts` route/view functions, often with
   interpolations (`${expr}`) and **nested** templates (an inner `html\`\`` inside a
   `.map()`).

The existing JSX stylistic rules operate on JSX AST nodes and cannot apply to
either surface. There is no shared preset for HTML, and the conventions the team
wants (one attribute per line, alphabetical attributes, indent, quotes, casing)
plus HTML correctness need an HTML-aware toolchain that covers both surfaces.

## Mechanism (decided)

**A new opt-in, standalone preset `withHtml`, built on
[`@html-eslint/eslint-plugin`](https://html-eslint.org) (`^0.64.0`), covering both
the `.html` file surface and the `html\`\`` template-literal surface.**

- Standalone — does *not* extend `withTypescript`/`withBase`. Spread after a JS/TS
  preset; ESLint applies each block by `files`:

  ```ts
  export default [
    ...withReact({ tsconfigRootDir: import.meta.dirname }),
    ...withHtml({ templateFiles: ['src/views/**/*.ts'] }),
  ];
  ```

- **`.html` surface:** a block scoped to `**/*.html` that sets `language: 'html/html'`
  and applies the full dabay6 rule set.
- **Template-literal surface:** an *opt-in* block scoped to caller-supplied
  `templateFiles` globs (`.ts`). It sets **no `language`** — the JS/TS preset the
  consumer already spreads provides the TS parser, and `@html-eslint` detects
  `html\`\`` tagged templates on top of it. It applies a **reduced** rule set (below).
- Pattern parallels the other opt-in spreads (`withZod`, `withTailwind`): minimal
  options, spread after a base preset, owns its final `dabay6/overrides` block.

Wiring uses the official ESLint-10 form: default import `html`, `plugins: { html }`,
rules prefixed `html/*` (prefix follows the plugins key). Rules are **hand-listed**
(not spread from `flat/recommended`) so the plugin key/prefix is deterministic and
the fragment-safe/template-safe subsets are explicit — the same curate-explicitly
approach as `base.ts`.

## Rule strategy (decided)

### `.html` surface — full set

Recommended-safe correctness + dabay6 stylistic, hand-listed under `html/*`:

- *Stylistic:* `attrs-newline` (`{ ifAttrsMoreThan: 1 }` → one attribute per line,
  single attr may stay inline), `sort-attrs` (alphabetical; default priority
  front-loads `id`/`type`/`class`/`style`), `indent` (2), `quotes` (double),
  `lowercase`, `element-newline`, `class-spacing`, `no-extra-spacing-tags`,
  `no-extra-spacing-text`, `no-trailing-spaces`, `no-multiple-empty-lines`.
- *Correctness:* `no-duplicate-attrs`, `no-duplicate-id`, `no-obsolete-attrs`,
  `no-obsolete-tags`, `require-closing-tags`, `require-li-container`, `use-baseline`,
  `no-multiple-h1`, `require-img-alt`, `no-target-blank`, `require-button-type`
  (guards accidental form submits — relevant to htmx), `no-invalid-entity`.
- **Off by default (fragment-safety):** `require-doctype`, `require-lang`,
  `require-title` are *omitted* (hand-listing means omission = off). htmx serves
  partials with no `<!doctype>`/`<html>`/`<head>`; these are the only recommended
  rules that error on a fragment. Re-enabled per `pageFiles`.

### Template-literal surface — reduced set

`html\`\`` templates are fragments by nature, are interpolated, and nest across
separate template literals. Only rules that are **structure-independent and
whitespace/indent-independent** are safe. `TEMPLATE_HTML_RULES` =

- `sort-attrs` (**alphabetical — the core ask**), `lowercase`, `quotes` (double),
  `no-duplicate-attrs`, `no-duplicate-id`, `no-obsolete-attrs`, `no-obsolete-tags`,
  `require-button-type`, `no-target-blank`, `require-img-alt`, `no-invalid-entity`.
- **`attrs-newline` (one attribute per line) is included tentatively and validated**
  against the real nested/interpolated example (below). It is a whitespace rule, so
  inside a literal it can hit base-indentation fragility; if the behavior fixture
  shows noisy/incorrect output it is dropped from this surface. Net guarantee:
  alphabetical ordering on both surfaces; one-attribute-per-line guaranteed on
  `.html`, best-effort (validated) on template literals.

**Deliberately excluded from the template surface** (unsafe across template
boundaries / base-column-dependent): `require-li-container` (the inner `<li>`'s
`<ul>` is in a *different* template literal → guaranteed false positive), `indent`,
`element-newline`, `no-trailing-spaces`, `no-multiple-empty-lines`, `class-spacing`,
`no-extra-spacing-*`, `use-baseline`, `no-multiple-h1`, and all document rules.

### `pageFiles` option

Reconciles document-structure enforcement with fragment-safety: a glob array that
**re-enables** `require-doctype`/`require-lang`/`require-title` for full-page
templates only. Default `[]` → fully fragment-safe.

## Formatter ownership (non-issue, recorded)

The dabay6 toolchain does not format HTML (Biome's HTML support is experimental; no
Prettier), so `@html-eslint` owns HTML formatting on **both** surfaces. Biome does
not format inside `html\`\`` template literals either, so there is no conflict on the
template surface. `@dabay6/biome-config`'s `files.includes` is JS/TS-scoped
and never emits HTML formatting.

## htmx accommodations (non-issues, recorded)

- `hx-*` and `hx-on:*` (colon) attributes are custom attributes; no enabled rule
  rejects them. `lowercase` accepts them; `sort-attrs` orders them alphabetically.
- Fragment-safety on `.html` comes from the disabled document rules; on template
  literals from the reduced set (no structural/document rules).
- Behavior fixtures prove both: an `.html` htmx fragment and the `html\`\`` `taskList`
  example (nested `.map()`, interpolated `hx-get="/tasks/${t.id}"`/`${t.name}`).

## Public API

```ts
export const withHtml: (options?: WithHtmlOptions) => ConfigArray;
```

- **`WithHtmlOptions`** (`src/types/with-html-options.type.ts`):
  `{ pageFiles?: string[]; templateFiles?: string[]; overrides?: Linter.RulesRecord }`.
  - `pageFiles` default `[]` — globs where the three document rules are re-enabled.
  - `templateFiles` default `[]` — globs of `.ts` files linted for `html\`\``
    templates with the reduced set. Empty → no template-literal linting (the
    `.html`-only behavior is unchanged for non-opting consumers).
  - `overrides` — extra rules in a final `dabay6/overrides` block scoped to `**/*.html`
    (last-wins). Template-surface rule tuning is not covered by `overrides` (a
    consumer adds their own block); kept out of scope to keep the option simple.
- **`dabay6.configs.html`** — zero-config getter (`withHtml()` defaults: `.html` only),
  added to the `Dabay6Plugin` type and the `configs` const, mirroring `configs.react`.
- Named export `withHtml` and type export `WithHtmlOptions` from `src/index.ts`.

## Composition

```
withHtml({ overrides, pageFiles = [], templateFiles = [] } = {}) =
  tseslint.config(
    { files: ['**/*.html'], language: 'html/html', name: 'dabay6/html',
      plugins: { html }, rules: HTML_RULES },                      // full set, doc rules omitted
    ...(pageFiles.length
      ? [{ files: pageFiles, name: 'dabay6/html-pages', rules: {
          'html/require-doctype': 'error', 'html/require-lang': 'error',
          'html/require-title': 'error' } }]
      : []),
    ...(templateFiles.length
      ? [{ files: templateFiles, name: 'dabay6/html-templates',
          plugins: { html }, rules: TEMPLATE_HTML_RULES }]         // reduced set, NO language
      : []),
    ...(overrides ? [{ files: ['**/*.html'], name: 'dabay6/overrides', rules: overrides }] : []),
  )
```

`withHtml` owns its final `dabay6/overrides` block. (Exact `language` key and rule-id
prefix are pinned by the first behavior test against `0.64.0`; docs show
`language: 'html/html'` with `plugins: { html }` ⇒ `html/*`.)

## Files

- Create `src/html.ts` — `withHtml` + `HTML_RULES` / `TEMPLATE_HTML_RULES` constants.
- Create `src/types/with-html-options.type.ts` — `WithHtmlOptions`.
- Modify `src/index.ts` — export `withHtml` + `WithHtmlOptions`; add `configs.html`.
- Modify `src/types/dabay6-plugin.type.ts` — add the `html` member.
- Modify `README.md` — document `withHtml`, the presets table, `pageFiles`,
  `templateFiles`, and fragment-safety.
- Modify `package.json` — add `@html-eslint/eslint-plugin` (`^0.64.0`) to
  `dependencies`.

## Testing

- **Unit (`__tests__/html.test.ts`):**
  - `dabay6/html` block scoped to `**/*.html` with the stylistic + correctness rules;
    the three document rules absent by default.
  - `pageFiles` emits `dabay6/html-pages` re-enabling those three for the glob.
  - `templateFiles` emits `dabay6/html-templates` scoped to the glob with the reduced
    set and **without** `require-li-container`/`indent`/`language`.
  - `overrides` emits a final `dabay6/overrides` block (last).
- **Behavior (`__tests__/html-behavior.test.ts`):** real `ESLint`:
  - `.html` htmx fragment (`hx-get`/`hx-on:click`, no doctype) lints clean;
    mis-ordered attrs trip `sort-attrs`; single-line multi-attr trips `attrs-newline`;
    `require-doctype` fires only under `pageFiles`.
  - **Template literal:** the `taskList` example (nested `html\`\`` via `.map()`,
    interpolated attr value + children) lints under `templateFiles` — `sort-attrs`
    works, and `require-li-container` does **not** false-positive on the detached
    `<li>` (proving the exclusion). This fixture also decides whether `attrs-newline`
    survives on the template surface.
- **Discoverability:** `configs.html` getter test in `index.test.ts`.

## Interactions / non-issues (recorded)

- **ESLint 10:** `@html-eslint/eslint-plugin@0.64.0` peer is
  `>=8.0.0 || ^10.0.0-0` — supported. No deferral.
- **Global ignores:** `withHtml` relies on the co-spread base/TS preset's global
  ignores; standalone use is not a supported layout.
- **Template `.ts` parsing:** the template block sets no parser/language; it relies
  on the consumer's JS/TS preset providing the TS parser for those files, and the
  plugin detecting `html\`\`` templates. `withHtml` must be spread *after* the JS/TS
  preset (documented).

## Acceptance

- `withHtml`, `WithHtmlOptions` (`pageFiles`/`templateFiles` default `[]`,
  `overrides`), and `configs.html` are captured.
- `.html`: recommended-safe set with the three document rules off by default and
  opt-in re-enablement via `pageFiles`.
- Template literals: reduced set applied via `templateFiles`, with
  `require-li-container` excluded and `attrs-newline` validated against the real
  nested/interpolated example.
- htmx `hx-*`/`hx-on:` attributes lint clean on both surfaces, proven by fixtures.
- Non-issues (formatter ownership, ESLint 10, template `.ts` parsing) recorded.
- An implementation plan follows (via writing-plans).
