import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/hook-naming.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('hook-naming', rule, {
  invalid: [
    // Filename carries the redundant use prefix (camel and kebab forms).
    {
      code: 'export const useAuth = () => {};',
      errors: [{ messageId: 'filenameContainsUse' }],
      filename: 'useAuth.hook.ts',
    },
    {
      code: 'export const useAuth = () => {};',
      errors: [{ messageId: 'filenameContainsUse' }],
      filename: 'use-auth.hook.ts',
    },
    // Exported function/arrow not use-prefixed.
    {
      code: 'export function getAuth() {}',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.ts',
    },
    {
      code: 'export const getAuth = () => {};',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.ts',
    },
    // Same conventions apply to JSX-returning `.hook.tsx` files.
    {
      code: 'export const useAuth = () => {};',
      errors: [{ messageId: 'filenameContainsUse' }],
      filename: 'use-auth.hook.tsx',
    },
    {
      code: 'export const getAuth = () => {};',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.tsx',
    },
    // Indirect re-export: `function getAuth() {}` then `export { getAuth }`.
    {
      code: 'function getAuth() {}\nexport { getAuth };',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.ts',
    },
    {
      code: 'const getAuth = () => {};\nexport { getAuth };',
      errors: [{ messageId: 'exportNotUsePrefixed' }],
      filename: 'auth.hook.ts',
    },
  ],
  valid: [
    // Correct: stem has no use prefix, export is use-prefixed.
    { code: 'export const useAuth = () => {};', filename: 'auth.hook.ts' },
    { code: 'export function useAuth() {}', filename: 'auth.hook.ts' },
    // .hook.tsx is also recognised.
    { code: 'export const useAuth = () => {};', filename: 'auth.hook.tsx' },
    // Correctly-named indirect re-export.
    { code: 'function useAuth() {}\nexport { useAuth };', filename: 'auth.hook.ts' },
    // A non-exported helper in a hook file is not name-checked.
    { code: 'function getAuth() {}', filename: 'auth.hook.ts' },
    // Stem merely contains the letters "use" — not the prefix.
    { code: 'export const useMouse = () => {};', filename: 'mouse.hook.ts' },
    // Non-function exports (types/consts) are not name-checked.
    { code: 'export const MAX = 5;', filename: 'auth.hook.ts' },
    { code: 'export type Foo = string;', filename: 'auth.hook.ts' },
    // Not a .hook.ts file — rule does not apply.
    { code: 'export const getAuth = () => {};', filename: 'auth.ts' },
  ],
});
