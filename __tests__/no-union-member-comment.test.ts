import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-union-member-comment.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-union-member-comment', rule, {
  invalid: [
    // The canonical shape: a JSDoc block above each member, on both members.
    // The FIRST member's comment sits outside the union node's own range, so a
    // range-bounded search would miss it - this pins that it is reported.
    {
      code: `
        export type Probe =
          /** ZEBRA member doc. */
          | { kind: 'zebra'; z: number }
          /** APPLE member doc. */
          | { a: number; kind: 'apple' };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }, { messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
    // A comment placed AFTER the pipe is orphaned too.
    {
      code: `
        export type A =
          | /** ZEBRA doc. */ { kind: 'zebra' }
          | /** APPLE doc. */ { kind: 'apple' };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }, { messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
    // Line comments are orphaned the same way as block comments.
    {
      code: `
        export type B =
          // ZEBRA doc.
          | { kind: 'zebra' }
          // APPLE doc.
          | { kind: 'apple' };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }, { messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
    // Intersections have the identical bug and are enabled by this config.
    {
      code: `
        export type I =
          /** ZEBRA doc. */
          & { z: number }
          /** APPLE doc. */
          & { a: number };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }, { messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
    // Already-sorted order is NOT exempt: sorting keys WITHIN a member can change
    // which member sorts first, so today's correct order is not a stable state.
    {
      code: `
        export type S =
          /** APPLE doc. */
          | { a: number; kind: 'apple' }
          /** ZEBRA doc. */
          | { kind: 'zebra'; z: number };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }, { messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
    // Only one of several members documented - only that member is reported.
    {
      code: `
        export type One =
          | { kind: 'a' }
          /** only this one. */
          | { kind: 'b' }
          | { kind: 'c' };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
    // A union declared inline in a plain module counts too - dabay6/one-type-per-type-file
    // does nothing for a union that never reaches a .type.ts file.
    {
      code: `
        type Local =
          /** first. */
          | { kind: 'a' }
          | { kind: 'b' };
        
        export const x = (v: Local) => { return v };
      `,
      errors: [{ messageId: 'noUnionMemberComment' }],
      filename: 'a.ts',
    },
  ],
  valid: [
    // No comments on members at all.
    {
      code: `
        export type Clean = { kind: 'a' } | { kind: 'b' };
      `,
      filename: 'a.ts',
    },
    // The union's OWN JSDoc sits above the declaration and travels with it.
    {
      code: `
        /** The union's own doc. */
        export type Owned = { kind: 'a' } | { kind: 'b' };
      `,
      filename: 'a.ts',
    },
    // TRAILING comments ARE carried correctly by the sort fixer, so they are the
    // sanctioned escape hatch and must never be reported.
    {
      code: `
        export type T =
          | { kind: 'zebra' } /** ZEBRA doc. */
          | { kind: 'apple' }; /** APPLE doc. */
      `,
      filename: 'a.ts',
    },
    // Named members carry their docs on declarations, which sort-modules moves correctly.
    {
      code: `
        /** APPLE doc. */
        type Apple = { kind: 'apple' };
        /** ZEBRA doc. */
        type Zebra = { kind: 'zebra' };
        export type Named = Apple | Zebra;
      `,
      filename: 'a.ts',
    },
    // A single-member type is not a union node at all.
    {
      code: `
        export type Single =
          /** only member. */
          { kind: 'a' };
      `,
      filename: 'a.ts',
    },
    // Tooling directives are not documentation and have no trailing-comment remedy.
    {
      code: `
        export type D =
          // eslint-disable-next-line no-undef
          | { kind: 'a' }
          | { kind: 'b' };
      `,
      filename: 'a.ts',
    },
    {
      code: `
        export type Ts =
          // @ts-expect-error whatever
          | { kind: 'a' }
          | { kind: 'b' };
      `,
      filename: 'a.ts',
    },
  ],
});
