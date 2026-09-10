import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/require-jsdoc-public.ts';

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

ruleTester.run('require-jsdoc-public', rule, {
  invalid: [
    // Exported function declaration — public, no doc
    {
      code: 'export function f() {}',
      errors: [{ messageId: 'missingPublic' }],
    },
    // Exported const-arrow — public, no doc
    {
      code: 'export const g = () => {};',
      errors: [{ messageId: 'missingPublic' }],
    },
    // Public class method (no accessibility modifier = public)
    {
      code: 'class Svc { foo() {} }',
      errors: [{ messageId: 'missingPublic' }],
    },
    // Explicitly public class method
    {
      code: 'class Svc { public bar() {} }',
      errors: [{ messageId: 'missingPublic' }],
    },
    // Exported default function
    {
      code: 'export default function main() {}',
      errors: [{ messageId: 'missingPublic' }],
    },
    // Two consecutive exported functions — the first is documented, the second is not.
    // The old getAllComments() approach falsely passed the second function because it
    // found the first function's JSDoc as "the last block comment before this node".
    {
      code: [
        '/** doc for first */',
        'export function first() {}',
        'export function second() {}',
      ].join('\n'),
      errors: [{ messageId: 'missingPublic' }],
    },
    // Exported type alias — public-tier, no doc
    { code: 'export type Foo = { a: string };', errors: [{ messageId: 'missingPublic' }], filename: 'foo.type.ts' },
    // Exported interface — public-tier, no doc
    { code: 'export interface Bar { a: string }', errors: [{ messageId: 'missingPublic' }], filename: 'bar.type.ts' },
    // Exported …Schema const — public-tier, no doc
    {
      code: 'export const FooSchema = z.object({});',
      errors: [{ messageId: 'missingPublic' }],
      filename: 'foo.schema.ts',
    },
  ],
  valid: [
    // Documented exported function
    { code: '/** doc */ export function f() {}' },
    // Constructor — exempt (a documented class covers its constructor; the
    // rule does not require separate constructor docs).
    { code: 'class Svc { constructor() {} }' },
    // JSDoc present but separated from the export by an `eslint-disable-next-line`
    // comment (which must sit adjacent to the declaration it targets). The block
    // must still be recognized — not just the immediately-preceding comment.
    {
      code: [
        '/** doc */',
        '// eslint-disable-next-line no-console -- real directive, must sit adjacent to its target',
        'export async function f() {}',
      ].join('\n'),
    },
    // Documented exported arrow
    { code: '/** doc */ export const g = () => {};' },
    // Non-exported function — that is internal, not public
    { code: 'function h() {}' },
    // Non-exported arrow — internal
    { code: 'const helper = () => {};' },
    // Private class method — not public
    { code: 'class Svc { private p() {} }' },
    // Protected class method — not public
    { code: 'class Svc { protected q() {} }' },
    // Inline callback arrow — not a top-level declarator
    { code: 'const arr = [1, 2]; arr.map(x => x);' },
    // Inline callback in exported call — the arrow itself is not the declarator
    { code: 'export const ids = items.map(x => x.id);' },
    // Getter — exempt
    { code: 'class Svc { get val() { return 1; } }' },
    // Setter — exempt
    { code: 'class Svc { set val(v: number) {} }' },
    // Object shorthand method — exempt
    { code: 'const obj = { foo() {} };' },
    // Documented public class method
    { code: 'class Svc { /** doc */ foo() {} }' },
    // Overload signatures are TSDeclareFunction — only implementation needs doc
    {
      code: [
        'export function add(a: number, b: number): number;',
        'export function add(a: string, b: string): string;',
        '/** doc */ export function add(a: number | string, b: number | string): number | string { return a; }',
      ].join('\n'),
    },
    // Documented exported type alias
    { code: '/** doc */\nexport type Foo = { a: string };', filename: 'foo.type.ts' },
    // Non-exported type alias — internal-tier, not public
    { code: 'type Foo = { a: string };', filename: 'foo.type.ts' },
    // Plain exported const — internal-tier, not public
    { code: 'export const MAX = 5;', filename: 'foo.ts' },
    // Ambient declaration files are exempt (consistent with no-type-outside-type-file /
    // no-inline-object-type) — would otherwise error as an undocumented exported type.
    // All three extensions, since `.d.mts` shims are as ambient as `.d.ts`.
    { code: 'export type Foo = { a: string };', filename: 'globals.d.ts' },
    { code: 'export type Foo = { a: string };', filename: 'globals.d.mts' },
    { code: 'export type Foo = { a: string };', filename: 'globals.d.cts' },
  ],
});
