import type { Rule } from 'eslint';

/** Where the rule docs are published: the Rules section of the documentation site. */
const RULE_DOCS_BASE_URL = 'https://dabay6.github.io/eslint-config/rules/';

/**
 * Copies each rule with `meta.docs.url` pointing at its page on the documentation
 * site, which is built from `src/rules/<name>.md` and named by the key the rule is
 * registered under. The rule modules themselves are left
 * unchanged, so the URL is set in this one place for every rule, including the
 * rules `createFolderRule` builds.
 *
 * @param rules - The rules, keyed by their registered names
 * @returns New rule objects, keyed the same way, each with `meta.docs.url` set
 */
export const withDocsUrls = (rules: Record<string, Rule.RuleModule>): Record<string, Rule.RuleModule> => {
  return Object.fromEntries(
    Object.entries(rules).map(([name, rule]) => {
      const docs = { ...rule.meta?.docs, url: `${RULE_DOCS_BASE_URL}${name}` };

      return [name, { ...rule, meta: { ...rule.meta, docs } }];
    })
  );
};
