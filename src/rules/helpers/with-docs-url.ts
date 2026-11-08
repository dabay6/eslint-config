import type { Rule } from 'eslint';

/** Where the rule docs are published: `src/rules/` on the repository's `main` branch. */
const RULE_DOCS_BASE_URL = 'https://github.com/dabay6/eslint-config/blob/main/src/rules/';

/**
 * Copies each rule with `meta.docs.url` pointing at its doc, `src/rules/<name>.md`,
 * named by the key it is registered under. The rule modules themselves are left
 * unchanged, so the URL is set in this one place for every rule, including the
 * rules `createFolderRule` builds.
 *
 * @param rules - The rules, keyed by their registered names
 * @returns New rule objects, keyed the same way, each with `meta.docs.url` set
 */
export const withDocsUrls = (rules: Record<string, Rule.RuleModule>): Record<string, Rule.RuleModule> => {
  return Object.fromEntries(
    Object.entries(rules).map(([name, rule]) => {
      const docs = { ...rule.meta?.docs, url: `${RULE_DOCS_BASE_URL}${name}.md` };

      return [name, { ...rule, meta: { ...rule.meta, docs } }];
    }),
  );
};
