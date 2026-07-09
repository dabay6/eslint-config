import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/props-name-suffix.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('props-name-suffix', rule, {
  invalid: [
    {
      code: 'export type Foo = { a: string };',
      errors: [{ messageId: 'notPropsSuffix' }],
      filename: 'foo.props.ts',
    },
    {
      code: 'export interface Bar { a: string }',
      errors: [{ messageId: 'notPropsSuffix' }],
      filename: 'bar.props.ts',
    },
    // Indirect export via a specifier list — declared locally, then re-exported.
    {
      code: 'type Foo = { a: string };\nexport type { Foo };',
      errors: [{ messageId: 'notPropsSuffix' }],
      filename: 'foo.props.ts',
    },
    {
      code: 'interface Bar { a: string }\nexport { Bar };',
      errors: [{ messageId: 'notPropsSuffix' }],
      filename: 'bar.props.ts',
    },
  ],
  valid: [
    { code: 'export type FooProps = { a: string };', filename: 'foo.props.ts' },
    { code: 'export interface BarProps { a: string }', filename: 'bar.props.ts' },
    // Non-exported helper types in a props file are out of scope.
    { code: 'type Local = { a: string };', filename: 'foo.props.ts' },
    // Not a .props.ts file — rule does not apply.
    { code: 'export type Foo = { a: string };', filename: 'foo.ts' },
    // Indirect export of a correctly-suffixed local declaration.
    { code: 'type FooProps = { a: string };\nexport type { FooProps };', filename: 'foo.props.ts' },
    // Re-export of an *imported* name via specifier list — not a local declaration.
    {
      code: 'import type { Foo } from \'./foo.type.ts\';\nexport type { Foo };',
      filename: 'foo.props.ts',
    },
    // `export … from '…'` barrel — no local declaration to check against.
    { code: 'export type { Foo } from \'./foo.type.ts\';', filename: 'foo.props.ts' },
  ],
});
