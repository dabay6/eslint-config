import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-namespace.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-namespace', rule, {
  invalid: [
    { code: 'import * as X from \'x\';', errors: [{ messageId: 'noNamespace' }], filename: 'a.ts' },
    { code: 'import Y, * as Z from \'y\';', errors: [{ messageId: 'noNamespace' }], filename: 'a.ts' },
  ],
  valid: [
    // Type-only namespace import is exempt (erased at compile time).
    { code: 'import type * as X from \'x\';', filename: 'a.ts' },
    // Named / default imports are unaffected.
    { code: 'import { a } from \'x\';', filename: 'a.ts' },
    { code: 'import D from \'x\';', filename: 'a.ts' },
    { code: 'import type { T } from \'x\';', filename: 'a.ts' },
  ],
});
