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
    // Non-exported type alias — internal-tier, no doc
    { code: 'type Foo = { a: string };', errors: [{ messageId: 'missingInternal' }], filename: 'foo.type.ts' },
    // Plain exported const — internal-tier regardless of export, no doc
    { code: 'export const MAX = 5;', errors: [{ messageId: 'missingInternal' }], filename: 'foo.ts' },
    // Plain non-exported const — internal-tier, no doc
    { code: 'const helper = 5;', errors: [{ messageId: 'missingInternal' }], filename: 'foo.ts' },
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
    // Inline callback arrow — not documentable; the outer plain top-level const
    // IS documentable under the new tier, so it carries a doc here.
    { code: '/** doc */\nconst arr = [1, 2];\narr.map(x => x);' },
    // Module-scope loop variables are not top-level statements — no JSDoc required.
    { code: 'for (const x of [1]) { void x; }' },
    { code: 'for (let i = 0; i < 1; i += 1) { void i; }' },
    // Getter — exempt
    { code: 'class Svc { get val() { return 1; } }' },
    // Setter — exempt
    { code: 'class Svc { set val(v: number) {} }' },
    // Object shorthand method — exempt; the outer plain top-level const IS
    // documentable under the new tier, so it carries a doc here.
    { code: '/** doc */\nconst obj = { foo() {} };' },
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
    // Exported type alias is public-tier, handled by require-jsdoc-public, not this rule
    { code: 'export type Foo = { a: string };', filename: 'foo.type.ts' },
    // Exported …Schema const is public-tier, handled by require-jsdoc-public, not this rule
    { code: 'export const FooSchema = z.object({});', filename: 'foo.schema.ts' },
    // Documented plain exported const
    { code: '/** doc */\nexport const MAX = 5;', filename: 'foo.ts' },
    // Ambient declaration files are exempt (consistent with no-type-outside-type-file /
    // no-inline-object-type) — would otherwise warn as an undocumented non-exported
    // type and an undocumented plain const. All three extensions.
    { code: 'type Foo = { a: string };\nexport const MAX = 5;', filename: 'globals.d.ts' },
    { code: 'type Foo = { a: string };\nexport const MAX = 5;', filename: 'globals.d.mts' },
    { code: 'type Foo = { a: string };\nexport const MAX = 5;', filename: 'globals.d.cts' },
  ],
});
