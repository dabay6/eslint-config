import html from '@html-eslint/eslint-plugin';
import type { Linter } from 'eslint';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { WithHtmlOptions } from './types/with-html-options.type.ts';

import { scriptRulesOff } from './script-rules.ts';

/** File globs the `.html` config blocks apply to. */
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
 * Reduced rule set for `html` template literals: only rules that are
 * structure-independent and whitespace/indent-independent, so nested templates and
 * `${…}` interpolation don't cause false positives. Excludes `require-li-container`
 * (the `<li>`'s `<ul>` may live in a different template literal), `indent`,
 * `element-newline`, and the whitespace rules. Also excludes `attrs-newline`: its
 * autofix dedents attributes to column 0 relative to the literal's own indentation,
 * garbling nested/interpolated templates rather than respecting their base indent.
 */
const TEMPLATE_HTML_RULES: Linter.RulesRecord = {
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

/** Builds the `dabay6/html-pages` block re-enabling document-structure rules, if requested. */
const buildPageBlock = (pageFiles: string[]): Linter.Config[] => {
  if (pageFiles.length === 0) {
    return [];
  }

  return [
    {
      files: pageFiles,
      language: 'html/html',
      name: 'dabay6/html-pages',
      plugins: { html },
      rules: Object.fromEntries(
        DOCUMENT_RULES.map((rule) => {
          return [rule, 'error'] as const;
        })
      ),
    },
  ];
};

/** Builds the `dabay6/html-templates` block linting `html` template literals, if requested. */
const buildTemplateBlock = (templateFiles: string[]): Linter.Config[] => {
  if (templateFiles.length === 0) {
    return [];
  }

  return [{ files: templateFiles, name: 'dabay6/html-templates', plugins: { html }, rules: TEMPLATE_HTML_RULES }];
};

/**
 * Opt-in ESLint preset for HTML — plain `.html` templates and `html` template
 * literals (htmx UIs). Standalone — spread after a JS/TS preset.
 *
 * @param options - `pageFiles` (re-enable document rules), `templateFiles` (lint
 *   `html` templates in these `.ts` globs), and `overrides`.
 * @returns A typescript-eslint flat-config array.
 */
export const withHtml = ({ overrides, pageFiles = [], templateFiles = [] }: WithHtmlOptions = {}): ConfigArray => {
  // tseslint.config() is deprecated in favor of defineConfig(); runtime identical
  // (see base.ts). The `language`/`plugins` shape here is HTML-specific.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config(
    // The presets' JavaScript rules apply to every file, and ESLint refuses them on an HTML one.
    { files: [...HTML_FILES, ...pageFiles], name: 'dabay6/html-script-rules-off', rules: scriptRulesOff() },
    {
      files: HTML_FILES,
      language: 'html/html',
      name: 'dabay6/html',
      plugins: { html },
      rules: HTML_RULES,
    },
    ...buildPageBlock(pageFiles),
    ...buildTemplateBlock(templateFiles),
    ...(overrides ? [{ files: HTML_FILES, name: 'dabay6/overrides', rules: overrides }] : [])
  );
};
