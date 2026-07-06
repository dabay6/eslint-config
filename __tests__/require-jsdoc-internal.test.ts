import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/require-jsdoc-internal.ts';

// Wire ESLint's RuleTester to vitest's test framework (vitest globals are off).
// eslint's types don't declare afterAll but it is settable at runtime.
(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  },
});

ruleTester.run('require-jsdoc-internal', rule, {
  invalid: [
    // Non-exported function declaration — internal, no doc
    {
      code: 'function h() {}',
      errors: [{ messageId: 'missingInternal' }],
    },
    // Non-exported const-arrow helper — internal
    {
      code: 'const helper = () => {};',
      errors: [{ messageId: 'missingInternal' }],
    },
    // Private class method — internal, no doc
    {
      code: 'class Svc { private p() {} }',
      errors: [{ messageId: 'missingInternal' }],
    },
    // Protected class method — internal, no doc
    {
      code: 'class Svc { protected q() {} }',
      errors: [{ messageId: 'missingInternal' }],
    },
    // Two consecutive module-level helpers — the first is documented, the second is not.
    // The old getAllComments() approach falsely passed the second function because it
    // found the first function's JSDoc as "the last block comment before this node".
    {
      code: [
        '/** doc for first */',
        'function first() {}',
        'function second() {}',
      ].join('\n'),
      errors: [{ messageId: 'missingInternal' }],
    },
  ],
  valid: [
    // Documented non-exported function
    { code: '/** doc */ function h() {}' },
    // Documented non-exported arrow
    { code: '/** doc */ const helper = () => {};' },
    // Exported function — that is public, not internal
    { code: 'export function f() {}' },
    // Exported arrow — public, not internal
    { code: 'export const g = () => {};' },
    // Inline callback arrow — not documentable
    { code: 'const arr = [1, 2]; arr.map(x => x);' },
    // Getter — exempt
    { code: 'class Svc { get val() { return 1; } }' },
    // Setter — exempt
    { code: 'class Svc { set val(v: number) {} }' },
    // Object shorthand method — exempt
    { code: 'const obj = { foo() {} };' },
    // Documented private method
    { code: 'class Svc { /** doc */ private p() {} }' },
    // Public class method is handled by require-jsdoc-public, not this rule
    { code: 'class Svc { foo() {} }' },
    // Private constructor — exempt (constructors are not documentable)
    { code: 'class Svc { private constructor() {} }' },
    // JSDoc present but separated from the declaration by an intervening
    // line comment — the block must still be recognized.
    {
      code: [
        '/** doc */',
        '// eslint-disable-next-line no-console -- real directive, must sit adjacent to its target',
        'async function first() {}',
      ].join('\n'),
    },
  ],
});
