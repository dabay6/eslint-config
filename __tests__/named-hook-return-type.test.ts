import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/named-hook-return-type.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('named-hook-return-type', rule, {
  valid: [
    { code: 'function useFoo(): UseFooResult { return x; }' },
    { code: 'const useBar = (): UseBarResult => x;' },
    { code: 'function notAHook(): { a: number } { return { a: 1 }; }' },
    { code: 'function useNoAnno() { return 1; }' },
  ],
  invalid: [
    { code: 'function useFoo(): { url: string } { return { url: "" }; }', errors: [{ messageId: 'inlineHookReturn' }] },
    { code: 'const useBar = (): { a: number } => ({ a: 1 });', errors: [{ messageId: 'inlineHookReturn' }] },
  ],
});
