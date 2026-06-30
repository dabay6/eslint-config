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
  valid: [
    { code: 'const label = cond ? "a" : "b";', filename: 'x.tsx' },
    { code: 'const n = cond ? 1 : 2;', filename: 'x.tsx' },
  ],
  invalid: [
    { code: 'const x = cond ? <div /> : <span />;', filename: 'x.tsx', errors: [{ messageId: 'jsxTernary' }] },
    { code: 'const x = cond ? <div /> : null;', filename: 'x.tsx', errors: [{ messageId: 'jsxTernary' }] },
    { code: 'const x = cond ? null : <span />;', filename: 'x.tsx', errors: [{ messageId: 'jsxTernary' }] },
  ],
});
