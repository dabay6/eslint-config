import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-jsx-ternary.ts';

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

ruleTester.run('no-jsx-ternary', rule, {
  invalid: [
    { code: 'const x = cond ? <div /> : <span />;', errors: [{ messageId: 'jsxTernary' }], filename: 'x.tsx' },
    { code: 'const x = cond ? <div /> : null;', errors: [{ messageId: 'jsxTernary' }], filename: 'x.tsx' },
    { code: 'const x = cond ? null : <span />;', errors: [{ messageId: 'jsxTernary' }], filename: 'x.tsx' },
  ],
  valid: [
    { code: 'const label = cond ? "a" : "b";', filename: 'x.tsx' },
    { code: 'const n = cond ? 1 : 2;', filename: 'x.tsx' },
  ],
});
