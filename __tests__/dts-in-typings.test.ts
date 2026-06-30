import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/dts-in-typings.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('dts-in-typings', rule, {
  invalid: [
    { code: 'declare const x: number;', errors: [{ messageId: 'dtsLocation' }], filename: 'src/types/env.d.ts' },
    { code: 'export {};', errors: [{ messageId: 'dtsLocation' }], filename: 'src/env.d.ts' },
  ],
  valid: [
    { code: 'export type X = string;', filename: 'src/typings/env.d.ts' },
    { code: 'declare const x: number;', filename: 'typings/foo.d.ts' },
    { code: 'export type X = string;', filename: 'src/foo.ts' },
  ],
});
