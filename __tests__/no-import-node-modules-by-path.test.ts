import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-import-node-modules-by-path.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-import-node-modules-by-path', rule, {
  invalid: [
    // import declarations, relative and absolute, run-time and type-only
    {
      code: 'import { x } from \'../../node_modules/pkg/x\';',
      errors: [{ data: { specifier: '../../node_modules/pkg/x' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'import \'/repo/node_modules/pkg/index.js\';',
      errors: [{ data: { specifier: '/repo/node_modules/pkg/index.js' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'import type { T } from \'../node_modules/pkg/types\';',
      errors: [{ data: { specifier: '../node_modules/pkg/types' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // export ... from declarations, run-time and type-only
    {
      code: 'export { y } from \'./node_modules/pkg/y\';',
      errors: [{ data: { specifier: './node_modules/pkg/y' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'export type { T } from \'./node_modules/pkg/t\';',
      errors: [{ data: { specifier: './node_modules/pkg/t' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'export * from \'../node_modules/pkg\';',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // import() with a string literal, and with a template literal that has no expressions
    {
      code: 'const lazy = import(\'../node_modules/pkg/lazy\');',
      errors: [{ data: { specifier: '../node_modules/pkg/lazy' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'const lazy = import(`../node_modules/pkg/lazy`);',
      errors: [{ data: { specifier: '../node_modules/pkg/lazy' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // require() and TypeScript's import x = require()
    {
      code: 'const cjs = require(\'../node_modules/pkg\');',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    {
      code: 'import cjs = require(\'../node_modules/pkg\');',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
    // import('...') types
    {
      code: 'type T = import(\'../node_modules/pkg\').T;',
      errors: [{ data: { specifier: '../node_modules/pkg' }, messageId: 'noImportNodeModulesByPath' }],
      filename: 'a.ts',
    },
  ],
  valid: [
    // A package imported by its name, or by a path inside it.
    { code: 'import { x } from \'pkg\';', filename: 'a.ts' },
    { code: 'import type { T } from \'pkg/types\';', filename: 'a.ts' },
    { code: 'const cjs = require(\'pkg\');', filename: 'a.ts' },
    // `node_modules` must be a whole path segment.
    { code: 'import { x } from \'./node_modules_backup/x\';', filename: 'a.ts' },
    // Only the forward-slash form `/node_modules/` is matched, by design.
    { code: 'import { x } from \'node_modules/pkg/x\';', filename: 'a.ts' },
    { code: 'import { x } from \'../node_modules\';', filename: 'a.ts' },
    { code: String.raw`import { x } from '..\\node_modules\\pkg\\x';`, filename: 'a.ts' },
    // A specifier built at run time is not checked.
    { code: 'const lazy = import(\'../node_modules/\' + name);', filename: 'a.ts' },
    { code: 'const lazy = import(`../node_modules/${name}`);', filename: 'a.ts' },
    { code: 'const cjs = require(name);', filename: 'a.ts' },
    // Only the bare `require` identifier is checked.
    { code: 'const cjs = loader.require(\'../node_modules/pkg\');', filename: 'a.ts' },
  ],
});
