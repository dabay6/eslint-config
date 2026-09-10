import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import pluginTestingLibrary from 'eslint-plugin-testing-library';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { NamedImportGroup } from './types/named-import-group.type.ts';
import type { WithPreactOptions } from './types/with-preact-options.type.ts';

import { jsxRules } from './jsx-rules.ts';
import { TEST_GLOBS } from './test-globs.ts';
import { withTypescript } from './typescript.ts';

/** Leading import groups hoisting `preact` (and `preact/*`) above other imports. */
const PREACT_GROUPS: NamedImportGroup[] = [
  { name: 'preact', patterns: ['^preact$', '^preact/.+'], position: 'leading' },
];

/**
 * ESLint preset for Preact. Mirrors {@link withReact} but tuned for the Preact
 * stack: reuses the shared JSX rules, hoists `preact` imports, wires the
 * framework-agnostic DOM testing-library rules (not the React-specific set), and
 * keeps the fast-refresh (Prefresh) export-hygiene rule.
 *
 * @param options - The same options as {@link withTypescript}, plus `componentLibrary`.
 * @returns A typescript-eslint flat-config array.
 */
export const withPreact = ({
  componentLibrary = false,
  namedGroups = [],
  overrides,
  ...options
}: WithPreactOptions = {}): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const configs = tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...PREACT_GROUPS, ...namedGroups] }),
    {
      ...(pluginTestingLibrary.configs['flat/dom'] as FlatConfig.Config),
      files: TEST_GLOBS,
      name: 'dabay6/testing-library-dom-tests-only',
    },
    ...jsxRules,
    reactRefresh.configs.vite(),
    {
      files: ['**/*.tsx'],
      name: 'dabay6/preact',
      // react-refresh (Prefresh HMR correctness): plugin registered by
      // reactRefresh.configs.vite() above; we only tune the rule.
      rules: {
        'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      },
    }
  );

  if (componentLibrary) {
    // Internal component packages don't need strict fast-refresh constraints.
    configs.push({
      name: 'dabay6/preact-component-library',
      rules: {
        'react-refresh/only-export-components': 'off',
      },
    });
  }

  if (overrides) {
    // Final block: withPreact owns `dabay6/overrides` (not passed down to withTypescript).
    configs.push({ name: 'dabay6/overrides', rules: overrides });
  }

  return configs;
};
