import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-children-prop.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true }, ecmaVersion: 'latest', sourceType: 'module' },
  },
});

ruleTester.run('no-children-prop', rule, {
  invalid: [
    { code: 'const x = <Foo children={bar} />;', errors: [{ messageId: 'noChildrenProp' }], filename: 'x.tsx' },
    { code: 'const x = <Foo children="hi" />;', errors: [{ messageId: 'noChildrenProp' }], filename: 'x.tsx' },
  ],
  valid: [
    { code: 'const x = <Foo>bar</Foo>;', filename: 'x.tsx' },
    { code: 'const x = <Foo bar={1} />;', filename: 'x.tsx' },
  ],
});
