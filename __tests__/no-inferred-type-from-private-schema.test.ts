import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-inferred-type-from-private-schema.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-inferred-type-from-private-schema', rule, {
  invalid: [
    // Private schema, exported inferred type.
    {
      code: 'const FooSchema = z.object({});\nexport type Foo = z.infer<typeof FooSchema>;',
      errors: [{ messageId: 'privateSchemaType' }],
      filename: 'foo.schema.ts',
    },
    // z.output variant.
    {
      code: 'const FooSchema = z.object({});\nexport type Foo = z.output<typeof FooSchema>;',
      errors: [{ messageId: 'privateSchemaType' }],
      filename: 'foo.schema.ts',
    },
    // Two leaks → two reports.
    {
      code:
        'const ASchema = z.object({});\nconst BSchema = z.object({});\n' +
        'export type A = z.infer<typeof ASchema>;\nexport type B = z.infer<typeof BSchema>;',
      errors: [{ messageId: 'privateSchemaType' }, { messageId: 'privateSchemaType' }],
      filename: 'foo.schema.ts',
    },
  ],
  valid: [
    // Schema exported inline — its inferred type may be exported.
    {
      code: 'export const FooSchema = z.object({});\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.schema.ts',
    },
    // Schema exported via specifier (declaration order: export after decl).
    {
      code: 'const FooSchema = z.object({});\nexport { FooSchema };\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.schema.ts',
    },
    // Private schema whose inferred type is also private — fully internal, fine.
    {
      code: 'const HelperSchema = z.object({});\ntype Helper = z.infer<typeof HelperSchema>;',
      filename: 'foo.schema.ts',
    },
    // Inferred from an imported schema (not a local const) — out of scope.
    {
      code: 'import { ImportedSchema } from \'./x.ts\';\nexport type Foo = z.infer<typeof ImportedSchema>;',
      filename: 'foo.schema.ts',
    },
    // Not a .schema.ts file — rule does not apply.
    {
      code: 'const FooSchema = z.object({});\nexport type Foo = z.infer<typeof FooSchema>;',
      filename: 'foo.ts',
    },
  ],
});
