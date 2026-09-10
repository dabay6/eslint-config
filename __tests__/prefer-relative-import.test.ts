import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, it } from 'vitest';

import { resolveAliasMap } from '@/alias-map.ts';
import rule from '@/rules/prefer-relative-import.ts';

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

// A synthetic project: pure string aliases, so these cases never touch disk.
const ALIASES = {
  aliases: {
    '#src/*': ['/proj/src/*'],
    '@app': ['/proj/src/app/index.ts'],
    '@feat/*': ['/proj/src/features/*'],
  },
};
const HOOK = '/proj/src/features/um/hooks/detail.hook.ts';

// A real on-disk project, for the baseUrl and root-relative branches that
// only report when the target actually exists.
const APP_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'relative-import-app');
const APP = resolveAliasMap(APP_ROOT);
const APP_OPTIONS = { aliases: APP.aliases, baseUrl: APP.baseUrl, rootDir: APP.rootDir };
const UTIL_INDEX = `${APP.rootDir}/src/utilities/index.ts`;

ruleTester.run('prefer-relative-import', rule, {
  invalid: [
    // Alias resolving into a subdirectory of the current file's directory
    {
      code: 'import type { C } from \'@feat/um/hooks/types/detail-config.type\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'import type { C } from \'./types/detail-config.type\';',
    },
    // Alias resolving to a file in the same directory
    {
      code: 'import { sibling } from \'@feat/um/hooks/sibling\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'import { sibling } from \'./sibling\';',
    },
    // package.json "#" subpath alias
    {
      code: 'import { s } from \'#src/features/um/hooks/sibling\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'import { s } from \'./sibling\';',
    },
    // Named re-export
    {
      code: 'export { sibling } from \'@feat/um/hooks/sibling\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'export { sibling } from \'./sibling\';',
    },
    // Barrel re-export
    {
      code: 'export * from \'@feat/um/hooks/types/detail-config.type\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'export * from \'./types/detail-config.type\';',
    },
    // Dynamic import with a literal source
    {
      code: 'const m = await import(\'@feat/um/hooks/sibling\');',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'const m = await import(\'./sibling\');',
    },
    // Double-quoted source keeps its quote style
    {
      code: 'import { s } from "@feat/um/hooks/sibling";',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'import { s } from "./sibling";',
    },
    // An explicit extension in the specifier is carried over verbatim
    {
      code: 'import { s } from \'@feat/um/hooks/sibling.js\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: HOOK,
      options: [ALIASES],
      output: 'import { s } from \'./sibling.js\';',
    },
    // Exact (non-wildcard) alias pointing below the current file
    {
      code: 'import a from \'@app\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: '/proj/src/app/config.ts',
      options: [ALIASES],
      output: 'import a from \'./index.ts\';',
    },
    // baseUrl-relative bare specifier, target exists on disk
    {
      code: 'import type { Some } from \'src/utilities/types/some.type\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: UTIL_INDEX,
      options: [APP_OPTIONS],
      output: 'import type { Some } from \'./types/some.type\';',
    },
    // Vite-style root-relative specifier, target exists on disk
    {
      code: 'import type { Some } from \'/src/utilities/types/some.type\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: UTIL_INDEX,
      options: [APP_OPTIONS],
      output: 'import type { Some } from \'./types/some.type\';',
    },
    // A multi-target paths entry falls through to the target that exists on disk
    {
      code: 'import type { Some } from \'@multi/types/some.type\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: UTIL_INDEX,
      options: [APP_OPTIONS],
      output: 'import type { Some } from \'./types/some.type\';',
    },
    // Root-relative specifier naming a directory: resolves through the `/index.*` probe
    {
      code: 'import { util } from \'/src/utilities\';',
      errors: [{ messageId: 'preferRelative' }],
      filename: `${APP.rootDir}/src/index.ts`,
      options: [APP_OPTIONS],
      output: 'import { util } from \'./utilities\';',
    },
  ],
  valid: [
    // Already relative — nothing to shorten
    { code: 'import type { C } from \'./types/detail-config.type\';', filename: HOOK, options: [ALIASES] },
    // Alias resolving ABOVE the current file stays an alias (no ../ is ever emitted)
    { code: 'import { u } from \'@feat/um/index\';', filename: HOOK, options: [ALIASES] },
    // Bare package specifier
    { code: 'import react from \'react\';', filename: HOOK, options: [ALIASES] },
    // Node builtin
    { code: 'import fs from \'node:fs\';', filename: HOOK, options: [ALIASES] },
    // Query-suffixed asset specifier is left alone
    { code: 'import raw from \'@feat/um/hooks/sibling?raw\';', filename: HOOK, options: [ALIASES] },
    // Self-import resolves to the current file — nothing to report
    { code: 'import { d } from \'@feat/um/hooks/detail.hook\';', filename: HOOK, options: [ALIASES] },
    // Dynamic import with a non-literal source cannot be resolved
    { code: 'const m = await import(spec);', filename: HOOK, options: [ALIASES] },
    // With no options the rule is a no-op
    { code: 'import { s } from \'@feat/um/hooks/sibling\';', filename: HOOK },
    // A scoped package contains a slash just like a baseUrl-relative path, so it
    // is the case most at risk of being mistaken for one.
    {
      code: 'import thing from \'@scope/pkg\';',
      filename: `${APP.rootDir}/src/index.ts`,
      options: [APP_OPTIONS],
    },
    // A scoped package with a deep subpath, same guard
    {
      code: 'import deep from \'@scope/pkg/lib/deep\';',
      filename: `${APP.rootDir}/src/index.ts`,
      options: [APP_OPTIONS],
    },
    // A bare package name must not be mistaken for a baseUrl-relative path
    {
      code: 'import get from \'lodash/get\';',
      filename: `${APP.rootDir}/src/index.ts`,
      options: [APP_OPTIONS],
    },
  ],
});
