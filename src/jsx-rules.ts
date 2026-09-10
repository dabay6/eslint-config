import tseslint, { type ConfigArray } from 'typescript-eslint';

import { dabay6Plugin } from './plugin.ts';

/**
 * Shared JSX hygiene for `.tsx` files, used by every JSX-based preset
 * (`withReact`, `withInk`, `withPreact`): enables JSX parsing and wires the
 * `@stylistic/jsx-*` rules, `dabay6/no-jsx-ternary`, and `perfectionist/sort-jsx-props`.
 * Framework-agnostic — it carries no `react-refresh` rule and no `react` settings
 * (those are React/Preact-web concerns the individual presets add themselves).
 */
// tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
// defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
// FlatConfig types in this pinned dependency set. The runtime behavior is identical.
// eslint-disable-next-line @typescript-eslint/no-deprecated
export const jsxRules: ConfigArray = tseslint.config({
  files: ['**/*.tsx'],
  languageOptions: {
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
  name: 'dabay6/jsx',
  plugins: { dabay6: dabay6Plugin },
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
    'dabay6/no-jsx-ternary': 'error',
    'perfectionist/sort-jsx-props': [
      'error',
      {
        ignoreCase: true,
      },
    ],
  },
});
