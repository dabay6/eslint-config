import { RuleTester } from 'eslint';
import tsParser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';

import rule from '../src/rules/one-type-per-type-file.ts';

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

ruleTester.run('one-type-per-type-file', rule, {
  valid: [
    { code: 'export type Foo = { a: string };', filename: 'foo.type.ts' },
    { code: 'type Bar = string;', filename: 'bar.type.ts' },
    { code: 'type A = string; type B = number;', filename: 'helpers.ts' },
    { code: 'export type A = string; export type B = number;', filename: 'types.ts' },
  ],
  invalid: [
    {
      code: 'export type A = string;\nexport type B = number;',
      filename: 'thing.type.ts',
      errors: [{ messageId: 'extra' }],
    },
    {
      code: 'type A = string;\ninterface B { x: number }\ntype C = boolean;',
      filename: 'thing.type.ts',
      errors: [{ messageId: 'extra' }, { messageId: 'extra' }],
    },
  ],
});
