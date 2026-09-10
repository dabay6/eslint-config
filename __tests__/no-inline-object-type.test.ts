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
    // Nested member shapes inside a type alias / interface body — must be
    // extracted to a named (non-exported) type in the same file.
    {
      code: 'type T = { a: { b: number } };',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'interface I { a: { b: number } }',
      errors: [{ messageId: 'nested' }],
    },
    // The motivating case: every nested shape in an exported row type.
    {
      code: [
        'export type RawIssueRow = {',
        '  assignees: { login: string }[];',
        '  author: { login: string };',
        '  labels: { color: string; name: string }[];',
        '  milestone?: { title: string };',
        '  number: number;',
        '};',
      ].join('\n'),
      errors: [
        { messageId: 'nested' },
        { messageId: 'nested' },
        { messageId: 'nested' },
        { messageId: 'nested' },
      ],
    },
    // Index, method, call and construct signature bodies.
    {
      code: 'type T = { [k: string]: { a: number } };',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'type T = { m(): { a: number } };',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'interface I { (): { a: number } }',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'interface I { new (): { a: number } }',
      errors: [{ messageId: 'nested' }],
    },
    // Mapped type value position.
    {
      code: 'type M = { [K in Keys]: { a: number } };',
      errors: [{ messageId: 'nested' }],
    },
    // Tuple member label (`TSNamedTupleMember`) and rest element (`TSRestType`)
    // are transparent wrappers too — the walk must not stop before reaching
    // the owning property signature.
    {
      code: 'type T = { item: [entry: { id: string }] };',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'type T = { items: [...{ id: string }[]] };',
      errors: [{ messageId: 'nested' }],
    },
    // TSFunctionType return position — type-level, but still an anonymous shape.
    {
      code: 'type F = () => { a: number };',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'type T = { fn: () => { a: number } };',
      errors: [{ messageId: 'nested' }],
    },
    {
      code: 'type C = new () => { a: number };',
      errors: [{ messageId: 'nested' }],
    },
    // A generic argument inside a type predicate return still hangs off a
    // type-level function; the TSTypePredicate must not be mistaken for a
    // value-position owner.
    {
      code: 'type G = (x: unknown) => x is Array<{ valid: true }>;',
      errors: [{ messageId: 'nested' }],
    },
    // The same generic-argument-under-predicate shape on a real function is
    // still a value position and must stay `inline`.
    {
      code: 'function f(x: unknown): x is Array<{ valid: true }> { return true; }',
      errors: [{ data: { position: 'a generic type argument' }, messageId: 'inline' }],
    },
    // Only the outermost literal is reported — nesting inside an already
    // reported literal is one problem, not two.
    {
      code: 'function f(o: { a: { b: number } }): void {}',
      errors: [{ messageId: 'inline' }],
    },
    {
      code: 'const x = y as { a: { b: number } };',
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
    // Nested member shapes that are already named types stay valid.
    'type T = { a: Foo };',
    'interface I { a: Foo }',
    // Empty nested shapes carry no custom shape.
    'type T = { a: {} };',
    // .d.ts stays exempt for nested members too.
    { code: 'declare type T = { a: { b: number } };', filename: 'vendor.d.ts' },
    // Declaration-position unions/arrays of named types are out of scope.
    'type Msg = { kind: \'a\' } | { kind: \'b\' };',
    'type Rows = { id: string }[];',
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
    // The extended exemption covers the nested path too, not just value positions.
    { code: 'type T = { a: { b: number } };', filename: 'vendor.d.mts' },
    { code: 'type T = { a: { b: number } };', filename: 'vendor.d.cts' },
  ],
});
