import { RuleTester } from 'eslint';
import tsParser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';

import rule from '../src/rules/no-inline-object-type.ts';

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

ruleTester.run('no-inline-object-type', rule, {
  valid: [
    'const x = y as Foo;',
    'const v = (event.target as HTMLInputElement).value;',
    'const r = y as Record<string, unknown>;',
    'const a = parse() as Array<string>;',
    'const p = y as Partial<User>;',
    'const loc = useLocation<LoginState>();',
    'const e = y as {};',
    'function f(opts: { a: string }) { return opts.a; }',
    // Declaration-position unions/arrays are out of scope (not assertions/generics).
    "type Msg = { kind: 'a' } | { kind: 'b' };",
    'type Rows = { id: string }[];',
    'function g(): { a: string }[] { return []; }',
  ],
  invalid: [
    {
      code: 'const x = JSON.parse(s) as { schemaVersion?: unknown };',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
    {
      code: 'const v = (e as { message: string }).message;',
      errors: [{ messageId: 'inline' }],
    },
    {
      code: 'const t = <{ id: string }>x;',
      errors: [{ messageId: 'inline' }],
    },
    {
      code: 'const loc = useLocation<{ id: string }>();',
      errors: [{ messageId: 'inline', data: { position: 'a generic type argument' } }],
    },
    {
      code: 'const a = parse() as Array<{ id: string }>;',
      errors: [{ messageId: 'inline', data: { position: 'a generic type argument' } }],
    },
    // Object literal wrapped one level inside the cast — array, union, parens.
    {
      code: 'const rows = JSON.parse(s) as { name: string }[];',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
    {
      code: 'const u = x as { path: string } | undefined;',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
    {
      code: 'const w = x as ({ id: string });',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
    {
      code: 'const i = x as { a: number } & Other;',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
    // Tuple and type-operator wrappers (TSTupleType, TSTypeOperator).
    {
      code: 'const t = x as [{ id: string }];',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
    {
      code: 'const r = x as readonly { id: string }[];',
      errors: [{ messageId: 'inline', data: { position: 'a type assertion' } }],
    },
  ],
});
