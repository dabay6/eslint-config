import tsParser from '@typescript-eslint/parser';
import { flatConfigs as importXConfigs } from 'eslint-plugin-import-x';
import globals from 'globals';
import { parse as parseJsonc } from 'jsonc-parser';
import fs from 'node:fs';
import path from 'node:path';
import tsEslint, { type ConfigArray, configs as tsEslintConfigs } from 'typescript-eslint';

import type { TsProjectBlock } from './types/ts-project-block.type.ts';
import type { TsconfigShape } from './types/tsconfig-shape.type.ts';
import type { WithTypescriptOptions } from './types/with-typescript-options.type.ts';

import { withBase } from './base.ts';
import { NO_UNSAFE_RULES } from './no-unsafe.ts';
import { dabay6Plugin } from './plugin.ts';
import { resolverProject } from './preset-resolver.ts';
import { IMPORT_X_LOADER, resolverKey } from './resolver-key.ts';
import { TEST_GLOBS } from './test-globs.ts';

/** `import-x`'s own TypeScript config, less the resolver it names: the preset names its own ({@link resolverKey}). */
const IMPORT_X_TYPESCRIPT = {
  ...importXConfigs.typescript,
  settings: { ...importXConfigs.typescript.settings, 'import-x/resolver': {} },
};

/** Config block turning the `no-unsafe-*` family off (spread when `unsafe: false`). */
// tsEslint.config() is deprecated in favor of ESLint core's defineConfig(); see
// the note on the main return below. The runtime behavior is identical.
// eslint-disable-next-line @typescript-eslint/no-deprecated
const noUnsafeOff = tsEslint.config({
  name: 'dabay6/no-unsafe-off',
  rules: Object.fromEntries(
    NO_UNSAFE_RULES.map((rule) => {
      return [rule, 'off'] as const;
    })
  ),
});

/**
 * Escape the regular-expression metacharacters in `literal` so it matches itself.
 *
 * `internalPattern` entries are regular expressions, but a tsconfig `paths` key is a
 * literal specifier: the `.` in `index.js` must match a dot, not any character.
 *
 * @param literal - Text to match literally.
 * @returns `literal` with every metacharacter backslash-escaped.
 */
const escapeRegExp = (literal: string): string => {
  return literal.replace(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);
};

/**
 * Build the dabay6 TypeScript ESLint flat-config: the base config plus
 * typescript-eslint (recommended + strict/stylistic type-checked), the import
 * resolver settings, and the dabay6 custom rules at error (off in test files).
 * Internal import patterns are auto-derived from tsconfig paths and src folders.
 *
 * @param options - Optional internal patterns, named import groups, formatter, and tsconfig root dir.
 * @returns A typescript-eslint flat-config array.
 */
export const withTypescript = ({
  bun,
  formatter,
  gitignore,
  idLength,
  importPaths,
  internalPatterns = [],
  namedGroups = [],
  overrides,
  projectOverrides = [],
  testFiles,
  tsconfigRootDir = process.cwd(),
  unsafe = true,
}: WithTypescriptOptions = {}): ConfigArray => {
  const testFileGlobs = [...TEST_GLOBS, ...(testFiles?.globs ?? [])];
  const testFileOff = Object.fromEntries(
    (testFiles?.off ?? []).map((rule) => {
      return [rule, 'off'] as const;
    })
  );

  // Secondary tsconfig project scoped to the test files, when requested.
  let tsProjectTests: TsProjectBlock[] = [];

  if (testFiles?.project != null) {
    tsProjectTests = [
      {
        files: testFileGlobs,
        languageOptions: { parserOptions: { project: testFiles.project, tsconfigRootDir } },
        name: 'dabay6/tsproject-tests',
      },
    ];
  }

  // Secondary tsconfig project scoped to arbitrary file subsets. Emitted after
  // the test-file block so an explicit override wins for a file matching both.
  const tsProjectOverrides: TsProjectBlock[] = projectOverrides.map((override, index) => {
    return {
      files: override.files,
      languageOptions: { parserOptions: { project: override.project, tsconfigRootDir } },
      name: `dabay6/tsproject-override-${index}`,
    };
  });

  const tsConfigFilePath = path.join(tsconfigRootDir, 'tsconfig.json');
  // Read tsconfig to get path aliases. Parsed as JSONC, not JSON: `tsconfig.json` is JSONC by
  // specification -- TypeScript's own loader accepts `//` and `/* */` comments and trailing
  // commas -- and real tsconfigs use them, frequently to record why an option is set the way it
  // is. `JSON.parse` throws on the first comment, and because this runs while the flat config is
  // being constructed, the failure surfaces as `SyntaxError: Expected double-quoted property
  // name in JSON` with a byte offset and no filename, which reads like a broken eslint config
  // rather than an unparsed tsconfig.
  //
  // Stripping comments with a regex is not a substitute: a `//` inside a string value (a URL in
  // `paths`, or in a comment this parser must skip correctly) would be mangled by one.
  const tsconfig = parseJsonc(fs.readFileSync(tsConfigFilePath, 'utf-8')) as TsconfigShape;
  // map path aliases to internalPattern regexes (anchored exact-match for a literal
  // key, prefix-match for a glob key)
  const aliases = Object.keys(tsconfig.compilerOptions?.paths ?? {}).map((alias) => {
    // A glob key stands in for whatever follows it, so it keeps the `.+` suffix. An
    // exact key names one specifier and must be anchored instead: `^index.js.+` demands
    // a character after `index.js` and so never matches the very import it declares.
    return alias.includes('*') ? `^${escapeRegExp(alias.replace('*', ''))}.+` : `^${escapeRegExp(alias)}$`;
  });
  // get all folders in src to add as internal patterns (guard: missing dir returns [])
  let folders: string[] = [];

  try {
    folders = fs
      .readdirSync(path.join(tsconfigRootDir, 'src'), { withFileTypes: true })
      .filter((dirent) => {
        return dirent.isDirectory();
      })
      .map((dirent) => {
        return `${dirent.name}/.+`;
      });
  } catch {
    folders = [];
  }

  const baseConfig = [
    ...withBase({
      bun,
      formatter,
      gitignore,
      idLength,
      importPaths,
      internalPatterns: [...internalPatterns, ...aliases, ...folders, '^#'],
      namedGroups,
      tsconfigRootDir,
    }),
  ];

  // tsEslint.config() is deprecated in favor of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tsEslint.config(
    ...baseConfig,
    {
      // The type-aware parser + typescript-eslint configs are scoped to TS files
      // so a consumer's plain .js/.mjs (e.g. build scripts outside tsconfig) fall
      // through to the base JS config instead of hitting a "TSConfig does not
      // include this file" parse error.
      extends: [
        tsEslintConfigs.recommended,
        tsEslintConfigs.strictTypeCheckedOnly,
        tsEslintConfigs.stylisticTypeCheckedOnly,
        IMPORT_X_TYPESCRIPT,
      ],
      files: ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'],
      languageOptions: {
        globals: {
          ...globals.browser,
          ...globals.jest,
        },
        parser: tsParser,
        parserOptions: {
          ecmaVersion: 'latest',
          project: './tsconfig.json',
          tsconfigRootDir,
        },
      },
      name: 'dabay6/typescript',

      plugins: {
        dabay6: dabay6Plugin,
      },

      rules: {
        // TYPESCRIPT
        '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
        '@typescript-eslint/consistent-type-imports': 'error',
        '@typescript-eslint/naming-convention': [
          'error',
          { format: ['PascalCase'], selector: 'typeLike' },
          { format: ['PascalCase'], selector: 'enumMember' },
          // Destructured bindings are named by their source; do not enforce a format.
          { format: null, modifiers: ['destructured'], selector: 'variable' },
          // Variables are camelCase, PascalCase (components/schemas), or UPPER_CASE
          // (constants); leading underscore allowed. Deliberately lenient to avoid noise.
          { format: ['camelCase', 'PascalCase', 'UPPER_CASE'], leadingUnderscore: 'allow', selector: 'variable' },
        ],
        // migrated to biome
        '@typescript-eslint/no-empty-function': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-invalid-void-type': [
          'off',
          {
            allowAsThisParameter: true,
          },
        ],
        '@typescript-eslint/no-misused-promises': [
          'error',
          {
            checksVoidReturn: {
              attributes: false,
            },
          },
        ],
        '@typescript-eslint/no-unnecessary-condition': 'error',
        '@typescript-eslint/no-unnecessary-type-parameters': 'off',
        // migrated to biome
        '@typescript-eslint/no-unused-vars': [
          'off',
          {
            args: 'after-used',
            argsIgnorePattern: '^_',
            ignoreRestSiblings: true,
            vars: 'all',
            varsIgnorePattern: '^_',
          },
        ],
        '@typescript-eslint/no-useless-constructor': 'off',
        '@typescript-eslint/prefer-enum-initializers': 'error',
        '@typescript-eslint/prefer-for-of': 'off',
        '@typescript-eslint/prefer-literal-enum-member': [
          'error',
          {
            allowBitwiseExpressions: true,
          },
        ],
        '@typescript-eslint/prefer-promise-reject-errors': [
          'error',
          {
            allowEmptyReject: true,
          },
        ],
        '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
        // dabay6 custom rules
        'dabay6/descriptive-generic-name': 'error',
        'dabay6/dts-in-typings': 'error',
        'dabay6/hook-naming': 'error',
        'dabay6/named-hook-return-type': 'error',
        'dabay6/no-inferred-type-from-private-schema': 'error',
        'dabay6/no-inline-object-type': 'error',
        'dabay6/no-relative-parent-import': 'error',
        'dabay6/no-schema-outside-schema-file': 'error',
        'dabay6/no-type-outside-type-file': 'error',
        'dabay6/no-type-suffix-in-name': 'error',
        'dabay6/no-union-member-comment': 'error',
        'dabay6/one-type-per-type-file': 'error',
        'dabay6/require-jsdoc-internal': 'warn',
        'dabay6/require-jsdoc-public': 'error',
        'dabay6/schema-file-in-schemas-folder': 'error',
        'dabay6/schema-one-per-file': 'error',
        'dabay6/type-file-in-types-folder': 'error',
        // eslint-import-resolver-typescript v4 does not apply customConditions when
        // using TypeScript 6, so it cannot resolve workspace packages via the source
        // export condition (dist/ does not exist). TypeScript itself resolves these
        // correctly, so suppress the false positive here.
        'import-x/no-unresolved': ['error', { ignore: ['^#'] }],
      },
      settings: {
        'import-x/resolver': {
          [resolverKey(tsconfigRootDir, IMPORT_X_LOADER)]: {
            alwaysTryTypes: true,
            project: resolverProject(tsconfigRootDir),
          },
        },
      },
    },
    {
      files: testFileGlobs,
      name: 'dabay6/tests',
      rules: {
        'dabay6/no-inferred-type-from-private-schema': 'off',
        'dabay6/no-inline-object-type': 'off',
        'dabay6/no-schema-outside-schema-file': 'off',
        'dabay6/no-type-outside-type-file': 'off',
        'dabay6/no-union-member-comment': 'off',
        'dabay6/require-jsdoc-internal': 'off',
        'dabay6/require-jsdoc-public': 'off',
        'id-length': 'off',
        // Off in the shared tests block so `withReact` consumers (which register
        // the react-refresh plugin) get it disabled in test files; harmless for
        // `withTypescript`-only consumers where the plugin isn't registered.
        'react-refresh/only-export-components': 'off',
        'unicorn/no-empty-file': 'off',
        // Consumer-supplied extra test-file exemptions (last so they win).
        ...testFileOff,
      },
    },
    ...tsProjectTests,
    ...tsProjectOverrides,
    // Turn the no-unsafe-* family off when opted out. Placed before the final
    // overrides block so a consumer can still re-enable an individual rule via
    // `overrides` (last-wins).
    ...(unsafe ? [] : noUnsafeOff),
    // Final block: withTypescript owns `dabay6/overrides` (overrides is not passed
    // down to withBase), so it lands strictly last and wins.
    ...(overrides ? [{ name: 'dabay6/overrides', rules: overrides }] : [])
  );
};
