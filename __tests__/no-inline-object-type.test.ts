import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-inline-object-type.ts';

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
  invalid: [
    {
      code: 'const x = JSON.parse(s) as { schemaVersion?: unknown };',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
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
      errors: [{ data: { position: 'a generic type argument' }, messageId: 'inline' }],
    },
    {
      code: 'const a = parse() as Array<{ id: string }>;',
      errors: [{ data: { position: 'a generic type argument' }, messageId: 'inline' }],
    },
    // Object literal wrapped one level inside the cast — array, union, parens.
    {
      code: 'const rows = JSON.parse(s) as { name: string }[];',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
    },
    {
      code: 'const u = x as { path: string } | undefined;',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
    },
    {
      code: 'const w = x as ({ id: string });',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
    },
    {
      code: 'const i = x as { a: number } & Other;',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
    },
    // Tuple and type-operator wrappers (TSTupleType, TSTypeOperator).
    {
      code: 'const t = x as [{ id: string }];',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
    },
    {
      code: 'const r = x as readonly { id: string }[];',
      errors: [{ data: { position: 'a type assertion' }, messageId: 'inline' }],
    },
    // Type annotation positions — variable, parameter, return type.
    {
      code: 'let parsed: { mcpServers: Record<string, unknown> };',
      errors: [{ data: { position: 'a type annotation' }, messageId: 'inline' }],
    },
    {
      code: 'function f(opts: { a: number }): void {}',
      errors: [{ messageId: 'inline' }],
    },
    {
      code: 'const g = (): { ok: boolean } => ({ ok: true });',
      errors: [{ messageId: 'inline' }],
    },
    // Annotation with wrapper combinator — should still be flagged.
    { code: 'function h(x: { a: string }): void {}', errors: [{ messageId: 'inline' }] },
    // Class-field type annotation — value position, must be flagged.
    {
      code: 'class C { x: { a: number } }',
      errors: [{ data: { position: 'a type annotation' }, messageId: 'inline' }],
    },
    // Destructured-parameter type annotation — value position, must be flagged.
    {
      code: 'const fn = ({ bar }: { bar: string }) => bar;',
      errors: [{ data: { position: 'a type annotation' }, messageId: 'inline' }],
    },
    {
      code: 'function d([a]: { a: number }[]) { return a; }',
      errors: [{ messageId: 'inline' }],
    },
  ],
  valid: [
    'const x = y as Foo;',
    'const v = (event.target as HTMLInputElement).value;',
    'const r = y as Record<string, unknown>;',
    'const a = parse() as Array<string>;',
    'const p = y as Partial<User>;',
    'const loc = useLocation<LoginState>();',
    'const e = y as {};',
    // Named type references in annotation position — not inline literals.
    'let m: Record<string, number>;',
    'let a: Array<number>;',
    'let p: Partial<Foo>;',
    // Declaration-position unions/arrays of named types are out of scope.
    'type Msg = { kind: \'a\' } | { kind: \'b\' };',
    'type Rows = { id: string }[];',
    // Nested member shapes inside type/interface bodies — not in a value position.
    'type T = { a: { b: number } };',
    'interface I { a: { b: number } }',
    // Declaration files are exempt (tested via filename option). `.d.mts` and
    // `.d.cts` are ambient exactly as `.d.ts` is; covering only `.d.ts` let the
    // ESM/CJS forms fall through to the non-ambient path, where a project whose
    // `rootDir` forbids a plain `.type.ts` cannot satisfy the report at all.
    {
      code: 'declare const x: { id: string };',
      filename: 'vendor.d.ts',
    },
    {
      code: 'declare const x: { id: string };',
      filename: 'vendor.d.mts',
    },
    {
      code: 'declare const x: { id: string };',
      filename: 'vendor.d.cts',
    },
    // TSFunctionType return position — type-level, not a value position.
    'type F = () => { a: number };',
    'type T = { fn: () => { a: number } };',
  ],
});
