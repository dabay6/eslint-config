import eslint from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import { flatConfigs as importXConfigs } from 'eslint-plugin-import-x';
import { configs as perfectionistConfigs } from 'eslint-plugin-perfectionist';
import pluginUnicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { WithBaseOptions } from './types/with-base-options.type.ts';

import { resolveAliasMap } from './alias-map.ts';
import { biomeCompat } from './biome-compat.ts';
import { listedModules } from './builtin-modules.ts';
import { gitignoreBlocks } from './gitignore.ts';
import { dabay6Plugin } from './plugin.ts';

/** Default single-character identifiers exempt from the `id-length` rule. */
const DEFAULT_ID_LENGTH_EXCEPTIONS = ['_', 'a', 'b', 'e', 'g', 'i', 'r'];

/**
 * Build the dabay6 base ESLint flat-config (eslint-recommended for JS, import,
 * perfectionist, stylistic, unicorn). Import sorting is driven by the caller's
 * named groups and internal patterns.
 *
 * @param options - Optional internal patterns, named import groups, and formatter.
 * @returns A typescript-eslint flat-config array.
 */
export const withBase = ({
  bun = false,
  formatter,
  gitignore = true,
  idLength,
  importPaths,
  internalPatterns = [],
  namedGroups = [],
  overrides,
  tsconfigRootDir = process.cwd(),
}: WithBaseOptions = {}): ConfigArray => {
  const aliasMap = resolveAliasMap(tsconfigRootDir);
  const coreModules = listedModules(bun);
  const importPathOptions = {
    aliases: aliasMap.aliases,
    rootDir: aliasMap.rootDir,
    // Omitted rather than passed as undefined: the rule's schema is strict.
    ...(aliasMap.baseUrl == null ? {} : { baseUrl: aliasMap.baseUrl }),
  };

  const customGroups = namedGroups.map((g) => {
    return { elementNamePattern: g.patterns, groupName: g.name, type: 'alphabetical' as const };
  });
  const leading = namedGroups
    .filter((g) => {
      return g.position === 'leading';
    })
    .map((g) => {
      return g.name;
    });
  const internalNamed = namedGroups
    .filter((g) => {
      return g.position !== 'leading';
    })
    .map((g) => {
      return g.name;
    });
  const groups = [
    ...leading,
    ['builtin', 'external'],
    ...internalNamed,
    'type-internal',
    'internal',
    ['type-parent', 'type-sibling', 'type-index'],
    ['parent', 'sibling', 'index'],
    'unknown',
    'style',
  ];

  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config(
    // The project's own .gitignore, before the hard-coded list below: a `!` line in it can un-ignore
    // only what it ignores itself, never what the hard-coded list ignores.
    ...(gitignore ? gitignoreBlocks(tsconfigRootDir) : []),
    // setup global ignores
    {
      ignores: [
        '**/__mocks__',
        '**/.git/',
        '**/.history',
        '**/.husky',
        '**/.releaserc',
        '**/.turbo',
        '**/.vscode',
        '**/build',
        '**/coverage',
        '**/dist',
        '**/eslint.config.mjs',
        '**/node_modules/',
        '**/postcss.config.mjs',
        '**/tailwind.config.mjs',
        '**/tsdown.config.ts',
        '**/tsdown.config.mts',
      ],
      name: 'dabay6/ignores',
    },
    // javascript files
    {
      extends: [eslint.configs.recommended],
      files: ['**/*.js', '**/*.cjs', '**/*.mjs'],
      name: 'eslint/recommended',
    },
    importXConfigs.recommended,
    {
      // Spread recommended-natural but exclude sort-imports.
      // dabay6/base overrides it with caller-configured groups.
      ...perfectionistConfigs['recommended-natural'],
      name: 'perfectionist/recommended-natural',
      rules: Object.fromEntries(
        Object.entries(perfectionistConfigs['recommended-natural'].rules ?? {}).filter(([key]) => {
          return key !== 'perfectionist/sort-imports';
        })
      ),
    },
    {
      languageOptions: {
        ecmaVersion: 'latest',
        globals: {
          ...globals.node,
          Atomics: 'readonly',
          SharedArrayBuffer: 'readonly',
        },
        sourceType: 'module',
      },
      linterOptions: {
        reportUnusedDisableDirectives: true,
      },

      name: 'dabay6/base',

      plugins: {
        '@stylistic': stylistic,
        dabay6: dabay6Plugin,
        unicorn: pluginUnicorn,
      },

      rules: {
        // STYLISTIC
        '@stylistic/arrow-parens': ['error', 'always'],
        '@stylistic/arrow-spacing': [
          'error',
          {
            after: true,
            before: true,
          },
        ],
        '@stylistic/block-spacing': 'error',
        '@stylistic/dot-location': ['error', 'property'],
        '@stylistic/eol-last': ['error', 'always'],
        '@stylistic/function-call-argument-newline': ['error', 'consistent'],
        '@stylistic/function-call-spacing': ['error', 'never'],
        '@stylistic/implicit-arrow-linebreak': ['error', 'beside'],
        '@stylistic/indent': [
          'error',
          2,
          {
            ignoredNodes: ['ConditionalExpression'],
            offsetTernaryExpressions: false,
            SwitchCase: 1,
          },
        ],
        '@stylistic/linebreak-style': ['error', 'unix'],
        '@stylistic/lines-between-class-members': ['error', 'always'],
        '@stylistic/max-len': [
          'error',
          {
            code: 120,
            comments: 120,
            tabWidth: 2,
          },
        ],
        '@stylistic/no-floating-decimal': 'error',
        '@stylistic/no-multi-spaces': 'error',
        '@stylistic/no-multiple-empty-lines': 'error',
        '@stylistic/padding-line-between-statements': [
          'error',
          {
            blankLine: 'always',
            next: '*',
            prev: ['const', 'let', 'var'],
          },
          {
            blankLine: 'always',
            next: '*',
            prev: ['case', 'default'],
          },
          {
            blankLine: 'always',
            next: 'return',
            prev: '*',
          },
          {
            blankLine: 'always',
            next: '*',
            prev: 'directive',
          },
          {
            blankLine: 'any',
            next: ['const', 'let', 'var'],
            prev: ['const', 'let', 'var'],
          },
          {
            blankLine: 'any',
            next: 'directive',
            prev: 'directive',
          },
        ],
        '@stylistic/quotes': ['error', 'single'],
        '@stylistic/spaced-comment': [
          'error',
          'always',
          {
            // `!` keeps `/*! ... */` legal comments, which esbuild preserves in the bundle.
            markers: ['/', '!'],
          },
        ],
        // ESLINT
        'arrow-body-style': ['error', 'always'],
        camelcase: [
          'error',
          {
            ignoreImports: true,
            properties: 'never',
          },
        ],
        curly: 'off',
        'dabay6/no-import-dist': 'error',
        'dabay6/no-import-node-modules-by-path': 'error',
        'dabay6/no-namespace': 'warn',
        'default-case': 'off',
        'default-param-last': 'off',
        'for-direction': 'off',
        'id-length': [
          'error',
          {
            exceptions: [...DEFAULT_ID_LENGTH_EXCEPTIONS, ...(idLength?.exceptions ?? [])],
            min: idLength?.min ?? 2,
          },
        ],
        'import-x/newline-after-import': [
          'error',
          {
            considerComments: true,
            count: 1,
            exactCount: true,
          },
        ],
        'import-x/no-relative-packages': 'error',
        'new-cap': [
          'error',
          {
            capIsNew: true,
            newIsCap: true,
          },
        ],
        'no-console': 'off',
        'no-dupe-args': 'off',
        'no-dupe-keys': 'off',
        'no-duplicate-case': 'off',
        'no-duplicate-imports': 'error',
        // migrated to biome
        'no-empty-function': 'off',
        'no-fallthrough': [
          'off',
          {
            allowEmptyCase: true,
          },
        ],
        'no-lonely-if': 'off',
        'no-underscore-dangle': [
          'error',
          {
            allowInArrayDestructuring: true,
            allowInObjectDestructuring: false,
            enforceInClassFields: true,
            enforceInMethodNames: true,
          },
        ],
        'no-useless-constructor': 'off',
        // PERFECTIONIST
        'perfectionist/sort-classes': [
          'error',
          {
            groups: [
              // Index signature
              'index-signature',
              // Fields
              'public-static-property',
              'protected-static-property',
              'private-static-property',
              'public-decorated-property',
              'protected-decorated-property',
              'private-decorated-property',
              'public-abstract-property',
              'protected-abstract-property',
              'public-property',
              'protected-property',
              'private-property',
              'static-property',
              'abstract-property',
              'decorated-property',
              'property',
              // Accessors
              'public-static-accessor-property',
              'protected-static-accessor-property',
              'private-static-accessor-property',
              'public-decorated-accessor-property',
              'protected-decorated-accessor-property',
              'private-decorated-accessor-property',
              'public-abstract-accessor-property',
              'protected-abstract-accessor-property',
              'public-accessor-property',
              'protected-accessor-property',
              'private-accessor-property',
              'static-accessor-property',
              'abstract-accessor-property',
              'decorated-accessor-property',
              'accessor-property',
              // Constructors
              'public-constructor',
              'protected-constructor',
              'private-constructor',
              'constructor',
              // Getters
              'public-static-get-method',
              'protected-static-get-method',
              'private-static-get-method',
              'public-decorated-get-method',
              'protected-decorated-get-method',
              'private-decorated-get-method',
              'public-abstract-get-method',
              'protected-abstract-get-method',
              'public-get-method',
              'protected-get-method',
              'private-get-method',
              'static-get-method',
              'abstract-get-method',
              'decorated-get-method',
              'get-method',
              // Setters
              'public-static-set-method',
              'protected-static-set-method',
              'private-static-set-method',
              'public-decorated-set-method',
              'protected-decorated-set-method',
              'private-decorated-set-method',
              'public-abstract-set-method',
              'protected-abstract-set-method',
              'public-set-method',
              'protected-set-method',
              'private-set-method',
              'static-set-method',
              'abstract-set-method',
              'decorated-set-method',
              'set-method',
              // Methods
              'public-static-method',
              'protected-static-method',
              'private-static-method',
              'public-decorated-method',
              'protected-decorated-method',
              'private-decorated-method',
              'public-abstract-method',
              'protected-abstract-method',
              'public-method',
              'protected-method',
              'private-method',
              'static-method',
              'abstract-method',
              'decorated-method',
              'method',
              'unknown',
            ],
          },
        ],
        'perfectionist/sort-enums': [
          'error',
          {
            sortByValue: 'ifNumericEnum',
          },
        ],
        // possible group values
        // groups: [
        //   'conditional',
        //   'function',
        //   'import',
        //   'intersection',
        //   'keyword',
        //   'literal',
        //   'named',
        //   'object',
        //   'operator',
        //   'tuple',
        //   'union',
        //   'nullish',
        // ]
        'perfectionist/sort-imports': [
          'error',
          {
            customGroups,
            groups,
            internalPattern: [...internalPatterns, '~/.+'],
            newlinesBetween: 1,
            tsconfig: {
              filename: 'tsconfig.json',
              rootDir: './',
            },
          },
        ],
        'perfectionist/sort-intersection-types': [
          'error',
          {
            groups: ['named', 'unknown'],
          },
        ],
        'perfectionist/sort-union-types': [
          'error',
          {
            groups: ['named', ['intersection', 'union'], 'unknown'],
          },
        ],
        'prefer-promise-reject-errors': 'off',
        // UNICORN
        'unicorn/consistent-destructuring': 'error',
        'unicorn/custom-error-definition': 'error',
        'unicorn/empty-brace-spaces': 'error',
        // migrated to biome
        'unicorn/error-message': 'off',
        // migrated to biome
        'unicorn/explicit-length-check': 'off',
        // migrated to biome
        'unicorn/filename-case': [
          'off',
          {
            case: 'kebabCase',
          },
        ],
        'unicorn/no-abusive-eslint-disable': 'error',
        // migrated to biome
        'unicorn/no-array-for-each': 'off',
        'unicorn/no-empty-file': 'error',
        // migrated to biome
        'unicorn/no-for-loop': 'off',
        // migrated to biome
        'unicorn/no-instanceof-builtins': ['error', { strategy: 'loose' }],
        // migrated to biome
        'unicorn/no-lonely-if': 'off',
        'unicorn/no-new-array': 'error',
        'unicorn/no-unnecessary-slice-end': 'error',
        'unicorn/no-useless-spread': 'error',
        // migrated to biome
        'unicorn/no-useless-switch-case': 'off',
        'unicorn/prefer-math-min-max': 'error',
        // migrated to biome
        'unicorn/prefer-number-properties': 'off',
        'unicorn/prefer-regexp-test': 'error',
        'unicorn/prefer-spread': 'error',
        'unicorn/prefer-string-raw': 'error',
        'unicorn/prefer-string-slice': 'error',
        'unicorn/prefer-string-starts-ends-with': 'error',
        'unicorn/prefer-string-trim-start-end': 'error',
        'unicorn/prefer-switch': 'error',
        // migrated to biome
        'unicorn/throw-new-error': 'off',
      },
    },
    // Built-in modules the import resolvers would report as unresolved; nothing on Node without `bun: true`.
    ...(coreModules.length > 0
      ? [{ name: 'dabay6/builtin-modules', settings: { 'import-x/core-modules': coreModules } }]
      : []),
    // Import-shape rules, scoped so build scripts and root-level config files are
    // left alone. `no-relative-parent-import` is wired here only when the project
    // has an alias mechanism: a `withBase`-only (JavaScript) consumer without one
    // has no specifier but `../`, and the rule has no autofix and no advice to
    // give. This gate governs the base wiring only — `withTypescript` still wires
    // the rule unconditionally for TypeScript files, as it did before v6.
    {
      files: importPaths?.files ?? ['**/src/**'],
      name: 'dabay6/import-paths',
      rules: {
        ...(aliasMap.hasAliases ? { 'dabay6/no-relative-parent-import': 'error' } : {}),
        'dabay6/prefer-relative-import': ['error', importPathOptions],
      },
    },
    ...(formatter === 'biome' ? biomeCompat : []),
    // Final block, appended strictly last so consumer overrides win (last-wins).
    ...(overrides ? [{ name: 'dabay6/overrides', rules: overrides }] : [])
  );
};
