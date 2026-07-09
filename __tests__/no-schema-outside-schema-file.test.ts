import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-schema-outside-schema-file.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-schema-outside-schema-file', rule, {
  invalid: [
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'misplacedSchema' }],
      filename: 'foo.ts',
    },
    {
      code: 'export const FooSchema = z.object({}), BarSchema = z.object({});',
      errors: [{ messageId: 'misplacedSchema' }, { messageId: 'misplacedSchema' }],
      filename: 'foo.ts',
    },
    // Re-exported via a specifier — declared locally, then `export { … }`.
    {
      code: 'const FooSchema = z.object({});\nexport { FooSchema };',
      errors: [{ messageId: 'misplacedSchema' }],
      filename: 'foo.ts',
    },
  ],
  valid: [
    // Right home: a .schema.ts file.
    { code: 'export const FooSchema = z.object({});', filename: 'foo.schema.ts' },
    // Non-schema const anywhere is fine.
    { code: 'export const foo = 1;', filename: 'foo.ts' },
    // Non-exported schema const is out of scope (matches schema-one-per-file).
    { code: 'const FooSchema = z.object({});', filename: 'foo.ts' },
  ],
});
