import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';

import pluginJestDom from 'eslint-plugin-jest-dom';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import pluginTestingLibrary from 'eslint-plugin-testing-library';
import tseslint from 'typescript-eslint';

import type { WithReactOptions } from './types/with-react-options.type.ts';

import { withTypescript } from './typescript.ts';

const TEST_FILES = ['**/__tests__/**', '**/*.test.{ts,tsx}', '**/*.e2e.{ts,tsx}'];

const REACT_GROUPS = [
  { name: 'react', patterns: ['^react$'], position: 'leading' as const },
  { name: 'react-related', patterns: ['^react-.+', '^react-.+/.+', '^react.+'], position: 'leading' as const },
];

/**
 * A custom ESLint configuration for libraries that use React.
 */
export const withReact = ({
  internalPatterns = [],
  namedGroups = [],
  tsconfigRootDir = process.cwd(),
  componentLibrary = false,
}: WithReactOptions = {}) => {
  return tseslint.config(
    ...withTypescript({ internalPatterns, tsconfigRootDir, namedGroups: [...REACT_GROUPS, ...namedGroups] }),
    {
      ...(pluginJestDom.configs['flat/recommended'] as FlatConfig.Config),
      files: TEST_FILES,
      name: 'hsp/jest-dom-tests-only',
    },
    {
      ...(pluginTestingLibrary.configs['flat/dom'] as FlatConfig.Config),
      files: TEST_FILES,
      name: 'hsp/testing-library-dom-tests-only',
    },
    {
      ...(pluginTestingLibrary.configs['flat/react'] as FlatConfig.Config),
      files: TEST_FILES,
      name: 'hsp/testing-library-react-tests-only',
    },
    reactRefresh.configs.vite(),
    {
      name: 'hsp/react',
      files: ['**/*.tsx'],
      languageOptions: {
        parserOptions: {
          ecmaFeatures: {
            jsx: true,
          },
        },
      },
      rules: {
        '@stylistic/jsx-curly-spacing': [
          'error',
          {
            when: 'never',
          },
        ],
        '@stylistic/jsx-equals-spacing': ['error', 'never'],
        '@stylistic/jsx-max-props-per-line': [
          'error',
          {
            maximum: 1,
            when: 'always',
          },
        ],
        '@stylistic/jsx-self-closing-comp': [
          'error',
          {
            component: true,
            html: true,
          },
        ],
        'perfectionist/sort-jsx-props': [
          'error',
          {
            ignoreCase: true,
          },
        ],

        // ── react-refresh: still useful alongside Biome (HMR correctness) ──────
        'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      },
      settings: {
        react: {
          version: 'detect',
        },
      },
    },
    ...(componentLibrary
      ? [
          {
            name: 'hsp/react-component-library',
            rules: {
              // Internal component packages don't need strict react-refresh constraints
              'react-refresh/only-export-components': 'off' as const,
            },
          },
        ]
      : []),
  );
};
