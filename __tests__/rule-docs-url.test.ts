import type { Rule } from 'eslint';
import { describe, expect, test } from 'vitest';

import { dabay6Plugin } from '@/plugin.ts';

/** Where LINK-1 puts every rule's page: the documentation site's Rules section. */
const DOCS_URL = 'https://dabay6.github.io/eslint-config/rules/';

/** A rule file's module shape. */
type RuleModuleExports = {
  default: Rule.RuleModule;
}

/** Every registered rule name. */
const RULE_NAMES = Object.keys(dabay6Plugin.rules);

describe('rule doc links', () => {
  test.each(RULE_NAMES)('%s links to its page on the site', (name) => {
    const rule = dabay6Plugin.rules[name] as Rule.RuleModule;

    expect(rule.meta?.docs?.url).toBe(`${DOCS_URL}${name}`);
  });

  test.each(RULE_NAMES)('%s does not set its own url', async (name) => {
    const { default: rule } = (await import(`@/rules/${name}.ts`)) as RuleModuleExports;

    expect(rule.meta?.docs?.url).toBeUndefined();
  });
});
