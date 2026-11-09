import type { RuleOverrides } from './rule-overrides.type.ts';

/**
 * Options for {@link withHtml}.
 */
export type WithHtmlOptions = {
  /**
   * Extra rules merged last (last-wins), scoped to `.html` files.
   */
  overrides?: RuleOverrides;
  /**
   * Globs of full-page HTML templates on which the document-structure rules
   * (`require-doctype`, `require-lang`, `require-title`) are re-enabled. Empty
   * by default so htmx fragments/partials lint clean everywhere.
   *
   * @defaultValue []
   */
  pageFiles?: string[];
  /**
   * Globs of `.ts` files linted for `html` template literals with the reduced
   * template rule set. Empty by default so the `.html`-only behavior is unchanged
   * for consumers that do not opt in.
   *
   * @defaultValue []
   */
  templateFiles?: string[];
};
