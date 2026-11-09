import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-import-dist.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('no-import-dist', rule, {
  invalid: [
    // import declarations, run-time and type-only
    {
      code: 'import { x } from \'../dist/x\';',
      errors: [{ data: { specifier: '../dist/x' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import \'./dist\';',
      errors: [{ data: { specifier: './dist' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import d from \'dist\';',
      errors: [{ data: { specifier: 'dist' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import { y } from \'./lib/dist/y\';',
      errors: [{ data: { specifier: './lib/dist/y' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import type { T } from \'../dist/t\';',
      errors: [{ data: { specifier: '../dist/t' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // export ... from declarations, run-time and type-only
    {
      code: 'export { z } from \'./dist/z\';',
      errors: [{ data: { specifier: './dist/z' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'export type { T } from \'./dist/t\';',
      errors: [{ data: { specifier: './dist/t' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'export * from \'../dist\';',
      errors: [{ data: { specifier: '../dist' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // import() with a string literal, and with a template literal that has no expressions
    {
      code: 'const lazy = import(\'../dist/lazy\');',
      errors: [{ data: { specifier: '../dist/lazy' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'const lazy = import(`../dist/lazy`);',
      errors: [{ data: { specifier: '../dist/lazy' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // require() and TypeScript's import x = require()
    {
      code: 'const cjs = require(\'./dist/index.cjs\');',
      errors: [{ data: { specifier: './dist/index.cjs' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    {
      code: 'import cjs = require(\'../dist/cjs\');',
      errors: [{ data: { specifier: '../dist/cjs' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
    // import('...') types
    {
      code: 'type T = import(\'./dist/t\').T;',
      errors: [{ data: { specifier: './dist/t' }, messageId: 'noImportDist' }],
      filename: 'a.ts',
    },
  ],
  valid: [
    // A package path names a published file of a dependency.
    { code: 'import \'pkg/dist/style.css\';', filename: 'a.ts' },
    // Absolute and alias specifiers are not reported (IMP-1).
    { code: 'import { x } from \'/abs/dist/x\';', filename: 'a.ts' },
    { code: 'import { x } from \'@/dist/x\';', filename: 'a.ts' },
    // `dist` must be a whole path segment.
    { code: 'import { x } from \'./distance\';', filename: 'a.ts' },
    { code: 'import { x } from \'./lib/distribution/x\';', filename: 'a.ts' },
    { code: 'import { x } from \'../src/x\';', filename: 'a.ts' },
    // Specifiers are matched with forward slashes only; a backslash path is not reported.
    { code: String.raw`import { x } from '.\\dist\\x';`, filename: 'a.ts' },
    // A specifier built at run time is not checked.
    { code: 'const lazy = import(\'./dist/\' + name);', filename: 'a.ts' },
    { code: 'const lazy = import(`./dist/${name}`);', filename: 'a.ts' },
    { code: 'const cjs = require(name);', filename: 'a.ts' },
    // Only the bare `require` identifier is checked.
    { code: 'const cjs = loader.require(\'./dist/cjs\');', filename: 'a.ts' },
  ],
});
