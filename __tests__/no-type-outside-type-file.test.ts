import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-type-outside-type-file.ts';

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

ruleTester.run('no-type-outside-type-file', rule, {
  invalid: [
    // Exported inline form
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
    // Unexported top-level type/interface in a plain .ts file.
    {
      code: 'type Local = { a: number };',
      errors: [{ messageId: 'misplaced' }],
      filename: 'src/foo.ts',
    },
    {
      code: 'interface Local { a: number }',
      errors: [{ messageId: 'misplaced' }],
      filename: 'src/foo.ts',
    },
  ],
  valid: [
    // Exempt files: the type's rightful homes.
    { code: 'export type Foo = { a: string };', filename: 'foo.type.ts' },
    { code: 'export type Foo = z.infer<typeof FooSchema>;', filename: 'foo.schema.ts' },
    { code: 'export interface Foo { a: string }', filename: 'foo.d.ts' },
    { code: 'export type FooProps = { a: string };', filename: 'foo.props.ts' },
    // Unexported local type exempt in .type.ts
    { code: 'type Local = { a: number };', filename: 'src/foo.type.ts' },
    // Ambient declaration, in all three extensions. A `.type.d.mts` shim is one
    // type, alone, in a `types/` folder — yet before `.d.mts` was recognised it
    // was told to "move it to a types/ subfolder", which it cannot do: the
    // `.type.ts` this rule names fails `tsc` under a `rootDir` that excludes it,
    // which is why the `.d.mts` form exists.
    { code: 'type Amb = { a: number };', filename: 'src/foo.d.ts' },
    { code: 'type Amb = { a: number };', filename: 'src/foo.d.mts' },
    { code: 'type Amb = { a: number };', filename: 'src/foo.d.cts' },
    { code: 'export type LintMessage = { line: number };', filename: 'hooks/lib/types/lint-message.type.d.mts' },
    // Props file
    { code: 'type P = { a: number };', filename: 'src/foo.props.ts' },
    // Re-export (with from-clause) carries no local declaration — barrels stay legal.
    { code: 'export type { Foo } from \'./types/foo.type.js\';', filename: 'barrel.ts' },
    // Non-top-level (namespace-nested) type — only top-level is reported.
    { code: 'namespace N { export type X = string; }', filename: 'thing.ts' },
    // Re-export of an *imported* name via specifier list — not a local declaration.
    {
      code: 'import type { A } from \'./a.type.js\'; export type { A };',
      filename: 'helpers.ts',
    },
  ],
});
