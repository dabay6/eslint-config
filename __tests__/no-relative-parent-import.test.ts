import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-relative-parent-import.ts';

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

ruleTester.run('no-relative-parent-import', rule, {
  invalid: [
    // Static parent import declaration
    {
      code: 'import { x } from \'../lib/x.js\';',
      errors: [{ messageId: 'relativeParent' }],
    },
    // Static parent type-only import
    {
      code: 'import type { T } from \'../types/t.type.js\';',
      errors: [{ messageId: 'relativeParent' }],
    },
    // Named re-export from parent
    {
      code: 'export { y } from \'../lib/y.js\';',
      errors: [{ messageId: 'relativeParent' }],
    },
    // Barrel re-export (export *) from parent
    {
      code: 'export * from \'../lib/barrel.js\';',
      errors: [{ messageId: 'relativeParent' }],
    },
    // Bare parent-index import (no trailing slash or path segment)
    {
      code: 'import x from \'..\';',
      errors: [{ messageId: 'relativeParent' }],
    },
  ],
  valid: [
    // Same-directory relative import is fine
    { code: 'import { x } from \'./x.js\';' },
    // Bare-specifier (path alias) is fine
    { code: 'import { x } from \'lib/x.js\';' },
    // Dynamic import('../…') is the bundler carve-out — must be valid
    { code: 'const m = await import(\'../mcp/thing.js\');' },
    { code: 'const p = import(\'../mcp/thing.js\');' },
  ],
});
