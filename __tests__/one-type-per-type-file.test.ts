import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/one-type-per-type-file.ts';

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
  invalid: [
    {
      code: 'export type A = string;\nexport type B = number;',
      errors: [{ messageId: 'extra' }],
      filename: 'thing.type.ts',
    },
    {
      code: 'export type A = string;\nexport interface B { x: number }\nexport type C = boolean;',
      errors: [{ messageId: 'extra' }, { messageId: 'extra' }],
      filename: 'thing.type.ts',
    },
    // Local helper types are free; a second *export* is still reported.
    {
      code: 'type Login = { login: string };\nexport type A = { a: Login };\nexport type B = number;',
      errors: [{ messageId: 'extra' }],
      filename: 'thing.type.ts',
    },
    // Indirect export via a specifier list counts against the budget too.
    {
      code: 'export type A = string;\ntype B = number;\nexport { B };',
      errors: [{ messageId: 'extra' }],
      filename: 'thing.type.ts',
    },
    {
      code: 'export type A = string;\ntype B = number;\nexport type { B };',
      errors: [{ messageId: 'extra' }],
      filename: 'thing.type.ts',
    },
    // `export default interface Foo {}` is exported in place just like
    // `export type X = …`; a second exported type alongside it must still
    // be flagged rather than passed as the file's only export.
    {
      code: 'export default interface Foo { x: number }\nexport type Bar = string;',
      errors: [{ messageId: 'extra' }],
      filename: 'foo.type.ts',
    },
  ],
  valid: [
    { code: 'export type Foo = { a: string };', filename: 'foo.type.ts' },
    // A lone default-exported interface is the file's only export — fine.
    { code: 'export default interface Foo { a: string }', filename: 'foo.type.ts' },
    { code: 'type Bar = string;', filename: 'bar.type.ts' },
    // A single export via a specifier list is fine on its own.
    { code: 'type Foo = { a: string };\nexport { Foo };', filename: 'foo.type.ts' },
    // A `from`-clause re-export has no local declaration to resolve against
    // and never counts, direct exports notwithstanding.
    {
      code: 'export type A = string;\nexport { B } from \'./b.type.ts\';',
      filename: 'thing.type.ts',
    },
    // Unlimited non-exported helper types alongside the single export.
    {
      code: [
        'type Login = { login: string };',
        'type Label = { color: string; name: string };',
        'interface Milestone { title: string }',
        'export type RawIssueRow = {',
        '  author: Login;',
        '  labels: Label[];',
        '  milestone?: Milestone;',
        '};',
      ].join('\n'),
      filename: 'raw-issue-row.type.ts',
    },
    // A file with no exported type at all is still fine.
    { code: 'type A = string;\ntype B = number;', filename: 'thing.type.ts' },
    // A `from`-clause re-export exports another module's binding, not the local
    // declaration that happens to share its name.
    {
      code: [
        'export type Row = { a: number };',
        'type A = { x: number };',
        'export type { A } from \'./other.type.ts\';',
      ].join('\n'),
      filename: 'row.type.ts',
    },
    { code: 'type A = string; type B = number;', filename: 'helpers.ts' },
    { code: 'export type A = string; export type B = number;', filename: 'types.ts' },
  ],
});
