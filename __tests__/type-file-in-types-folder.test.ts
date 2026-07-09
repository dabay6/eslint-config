import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/type-file-in-types-folder.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('type-file-in-types-folder', rule, {
  invalid: [
    {
      code: 'export type Foo = string;',
      errors: [{ messageId: 'notInTypesFolder' }],
      filename: 'src/components/foo.type.ts',
    },
    {
      code: 'export type Foo = string;',
      errors: [{ messageId: 'notInTypesFolder' }],
      filename: 'foo.type.ts',
    },
  ],
  valid: [
    // Directly under types/
    { code: 'export type Foo = string;', filename: 'src/types/foo.type.ts' },
    // Nested grouping under types/
    { code: 'export type Foo = string;', filename: 'src/types/math/foo.type.ts' },
    { code: 'export type Foo = string;', filename: 'src/types/literals/foo.type.ts' },
    // Not a .type.ts file — rule does not apply.
    { code: 'export type Foo = string;', filename: 'src/components/foo.ts' },
  ],
});
