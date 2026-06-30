import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '../src/rules/no-exported-type-outside-type-file.ts';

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

ruleTester.run('no-exported-type-outside-type-file', rule, {
  invalid: [
    {
      code: 'export type A = string;',
      errors: [{ messageId: 'misplaced' }],
      filename: 'helpers.ts',
    },
    {
      code: 'export interface B { x: number }',
      errors: [{ messageId: 'misplaced' }],
      filename: 'service.ts',
    },
    {
      code: 'export type A = string;\nexport interface B { x: number }',
      errors: [{ messageId: 'misplaced' }, { messageId: 'misplaced' }],
      filename: 'thing.ts',
    },
    // Form 2: local declaration exported via specifier list (no from-clause).
    {
      code: 'type A = string;\nexport type { A };',
      errors: [{ messageId: 'misplaced' }],
      filename: 'helpers.ts',
    },
    {
      code: 'interface B { x: number }\nexport { B };',
      errors: [{ messageId: 'misplaced' }],
      filename: 'service.ts',
    },
  ],
  valid: [
    // Exempt files: the type's rightful homes.
    { code: 'export type Foo = { a: string };', filename: 'foo.type.ts' },
    { code: 'export type Foo = z.infer<typeof FooSchema>;', filename: 'foo.schema.ts' },
    { code: 'export interface Foo { a: string }', filename: 'foo.d.ts' },
    { code: 'export type FooProps = { a: string };', filename: 'foo.props.ts' },
    // Non-exported local type in a plain .ts file — out of scope.
    { code: 'type Local = string;', filename: 'helpers.ts' },
    // Re-export (with from-clause) carries no local declaration — barrels stay legal.
    { code: 'export type { Foo } from \'./types/foo.type.js\';', filename: 'barrel.ts' },
    // Non-top-level (namespace-nested) exported type — only top-level is reported.
    { code: 'namespace N { export type X = string; }', filename: 'thing.ts' },
    // Re-export of an *imported* name via specifier list — not a local declaration.
    {
      code: 'import type { A } from \'./a.type.js\'; export type { A };',
      filename: 'helpers.ts',
    },
  ],
});
