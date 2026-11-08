import type { Rule } from 'eslint';
import { describe, expect, test } from 'vitest';

import { dabay6Plugin } from '@/plugin.ts';

/** Where DOC-6 puts every rule's doc. */
const DOCS_URL = 'https://github.com/dabay6/eslint-config/blob/main/src/rules/';

/** A rule file's module shape. */
type RuleModuleExports = {
  default: Rule.RuleModule;
}

/** Every registered rule name. */
const RULE_NAMES = Object.keys(dabay6Plugin.rules);

describe('rule doc links', () => {
  test.each(RULE_NAMES)('%s links to its doc on main', (name) => {
    const rule = dabay6Plugin.rules[name] as Rule.RuleModule;

    expect(rule.meta?.docs?.url).toBe(`${DOCS_URL}${name}.md`);
  });

  test.each(RULE_NAMES)('%s does not set its own url', async (name) => {
    const { default: rule } = (await import(`../src/rules/${name}.ts`)) as RuleModuleExports;

    expect(rule.meta?.docs?.url).toBeUndefined();
  });
});
