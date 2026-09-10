import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import pluginJestDom from 'eslint-plugin-jest-dom';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import pluginTestingLibrary from 'eslint-plugin-testing-library';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { NamedImportGroup } from './types/named-import-group.type.ts';
import type { WithReactOptions } from './types/with-react-options.type.ts';

import { jsxRules } from './jsx-rules.ts';
import { dabay6Plugin } from './plugin.ts';
import { TEST_GLOBS } from './test-globs.ts';
import { withTypescript } from './typescript.ts';

/** Leading perfectionist import groups that hoist `react` and react-* packages above other imports. */
const REACT_GROUPS: NamedImportGroup[] = [
  { name: 'react', patterns: ['^react$'], position: 'leading' },
  { name: 'react-related', patterns: ['^react-.+', '^react-.+/.+', '^react.+'], position: 'leading' },
];

/**
 * A custom ESLint configuration for libraries that use React.
 *
 * @param options - The same options as {@link withTypescript}, plus `componentLibrary`.
 * @returns A typescript-eslint flat-config array.
 */
export const withReact = ({
  componentLibrary = false,
  namedGroups = [],
  overrides,
  ...options
}: WithReactOptions = {}): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const configs = tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...REACT_GROUPS, ...namedGroups] }),
    {
      ...(pluginJestDom.configs['flat/recommended'] as FlatConfig.Config),
      files: TEST_GLOBS,
      name: 'dabay6/jest-dom-tests-only',
    },
    {
      ...(pluginTestingLibrary.configs['flat/dom'] as FlatConfig.Config),
      files: TEST_GLOBS,
      name: 'dabay6/testing-library-dom-tests-only',
    },
    {
      ...(pluginTestingLibrary.configs['flat/react'] as FlatConfig.Config),
      files: TEST_GLOBS,
      name: 'dabay6/testing-library-react-tests-only',
    },
    ...jsxRules,
    reactRefresh.configs.vite(),
    {
      files: ['**/*.tsx'],
      name: 'dabay6/react',
      // react-refresh (HMR correctness): the plugin is registered by
      // reactRefresh.configs.vite() above; we only tune the rule + React settings.
      rules: {
        'dabay6/no-children-prop': 'error',
        'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      },
      settings: {
        react: {
          version: 'detect',
        },
      },
    },
    {
      files: ['**/*.props.ts'],
      name: 'dabay6/react-props',
      plugins: { dabay6: dabay6Plugin },
      rules: {
        'dabay6/props-name-suffix': 'error',
      },
    },
    {
      files: TEST_GLOBS,
      name: 'dabay6/react-props-tests-off',
      rules: {
        'dabay6/props-name-suffix': 'off',
      },
    }
  );

  if (componentLibrary) {
    // Internal component packages don't need strict react-refresh constraints.
    configs.push({
      name: 'dabay6/react-component-library',
      rules: {
        'react-refresh/only-export-components': 'off',
      },
    });
  }

  if (overrides) {
    // Final block: withReact owns `dabay6/overrides` (overrides is not passed down
    // to withTypescript), pushed strictly last — after componentLibrary — so it wins.
    configs.push({ name: 'dabay6/overrides', rules: overrides });
  }

  return configs;
};
