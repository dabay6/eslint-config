import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-type-suffix-in-name.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-type-suffix-in-name', rule, {
  valid: [
    { code: 'type Option = string;' },
    { code: 'export type UserCardStatus = { a: string };' },
    { code: 'interface Foo { a: number }' },
    { code: 'type MimeType = string;', options: [{ allow: ['MimeType'] }] },
  ],
  invalid: [
    { code: 'type OptionType = string;', errors: [{ messageId: 'typeSuffix' }] },
    { code: 'export interface UserType { a: number }', errors: [{ messageId: 'typeSuffix' }] },
    { code: 'type MimeType = string;', errors: [{ messageId: 'typeSuffix' }] },
  ],
});
