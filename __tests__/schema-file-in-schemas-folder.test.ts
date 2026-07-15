import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/schema-file-in-schemas-folder.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('schema-file-in-schemas-folder', rule, {
  invalid: [
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'notInSchemasFolder' }],
      filename: 'src/core/foo.schema.ts',
    },
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'notInSchemasFolder' }],
      filename: 'foo.schema.ts',
    },
  ],
  valid: [
    // Directly under schemas/
    { code: 'export const FooSchema = z.object({});', filename: 'src/schemas/foo.schema.ts' },
    // Nested grouping under schemas/
    { code: 'export const FooSchema = z.object({});', filename: 'src/schemas/task/foo.schema.ts' },
    { code: 'export const FooSchema = z.object({});', filename: 'src/core/schemas/foo.schema.ts' },
    // Not a .schema.ts file — rule does not apply.
    { code: 'export const FooSchema = z.object({});', filename: 'src/schemas.ts' },
  ],
});
