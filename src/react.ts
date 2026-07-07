import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import pluginTestingLibrary from 'eslint-plugin-testing-library';
import tseslint from 'typescript-eslint';

import type { WithReactOptions } from './types/with-react-options.type.ts';

import { hspPlugin } from './plugin.ts';
import { TEST_GLOBS } from './test-globs.ts';
import { withTypescript } from './typescript.ts';

/** Leading perfectionist import groups that hoist `react` and react-* packages above other imports. */
const REACT_GROUPS = [
  { name: 'react', patterns: ['^react$'], position: 'leading' as const },
  { name: 'react-related', patterns: ['^react-.+', '^react-.+/.+', '^react.+'], position: 'leading' as const },
];

/**
 * A custom ESLint configuration for libraries that use React.
 *
 * @param options - Component library flag, formatter, internal patterns, named groups, and tsconfig root.
 * @returns A typescript-eslint flat-config array.
 */
export const withReact = ({
  componentLibrary = false,
  formatter,
  idLength,
  internalPatterns = [],
  namedGroups = [],
  overrides,
  testFiles,
  tsconfigRootDir = process.cwd(),
  unsafe = true,
}: WithReactOptions = {}) => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const configs = tseslint.config(
    ...withTypescript({
      formatter,
      idLength,
      internalPatterns,
      namedGroups: [...REACT_GROUPS, ...namedGroups],
      testFiles,
      tsconfigRootDir,
      unsafe,
    }),
    {
      ...(pluginTestingLibrary.configs['flat/dom'] as FlatConfig.Config),
      files: TEST_GLOBS,
      name: 'hsp/testing-library-dom-tests-only',
    },
    {
      ...(pluginTestingLibrary.configs['flat/react'] as FlatConfig.Config),
      files: TEST_GLOBS,
      name: 'hsp/testing-library-react-tests-only',
    },
    reactRefresh.configs.vite(),
    {
      files: ['**/*.tsx'],
      languageOptions: {
        parserOptions: {
          ecmaFeatures: {
            jsx: true,
          },
        },
      },
      name: 'hsp/react',
      plugins: { hsp: hspPlugin },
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
        'hsp/no-jsx-ternary': 'error',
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
    }
  );

  if (componentLibrary) {
    // Internal component packages don't need strict react-refresh constraints.
    configs.push({
      name: 'hsp/react-component-library',
      rules: {
        'react-refresh/only-export-components': 'off',
      },
    });
  }

  if (overrides) {
    // Final block: withReact owns `hsp/overrides` (overrides is not passed down
    // to withTypescript), pushed strictly last — after componentLibrary — so it wins.
    configs.push({ name: 'hsp/overrides', rules: overrides });
  }

  return configs;
};
