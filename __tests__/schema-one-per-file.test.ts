import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/schema-one-per-file.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('schema-one-per-file', rule, {
  invalid: [
    {
      code: 'export const FooSchema = makeSchema();\nexport const BarSchema = makeSchema();',
      errors: [{ messageId: 'extraSchema' }],
      filename: 'foo.schema.ts',
    },
    {
      code: 'export const FooSchema = makeSchema(), BarSchema = makeSchema();',
      errors: [{ messageId: 'extraSchema' }],
      filename: 'foo.schema.ts',
    },
  ],
  valid: [
    { code: 'export const FooSchema = makeSchema();', filename: 'foo.schema.ts' },
    {
      code: 'export const FooSchema = makeSchema();\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.schema.ts',
    },
    { code: 'export const FooSchema = 1;\nexport const BarSchema = 2;', filename: 'foo.ts' },
  ],
});
