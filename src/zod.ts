import type { Linter } from 'eslint';
import zodPlugin from 'eslint-plugin-zod';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { WithZodOptions } from './types/with-zod-options.type.ts';

/**
 * Version-agnostic correctness / footgun rules. Safe for both Zod v3 and v4
 * because they do not depend on v4-only APIs. `consistent-schema-var-name`
 * defaults to the `Schema` suffix, matching the dabay6 naming convention and
 * closing the gap where an unsuffixed schema evades the file-placement rules.
 */
const CORRECTNESS_CORE: Linter.RulesRecord = {
  'zod/consistent-schema-output-type-style': 'error',
  'zod/consistent-schema-var-name': 'error',
  'zod/no-any-schema': 'error',
  'zod/no-coerce-boolean': 'error',
  'zod/no-duplicate-schema-methods': 'error',
  'zod/no-empty-custom-schema': 'error',
  'zod/no-optional-and-default-together': 'error',
  'zod/no-throw-in-refine': 'error',
  'zod/no-unknown-schema': 'error',
  'zod/require-brand-type-parameter': 'error',
  'zod/require-error-message': 'error',
};

/**
 * v4-only preference / deprecation rules. Added only when `version: 4`; these
 * reference APIs that do not exist (or are not deprecated) in Zod v3.
 *
 * `zod/no-unnecessary-readonly` and `zod/prefer-tuple-over-array-length` from
 * the docs are omitted: neither exists in the installed `eslint-plugin-zod`
 * (verified against `Object.keys(plugin.rules)`).
 *
 * `zod/consistent-object-schema-type` allows all three object factories: its
 * default (`object` only) rejects the `z.strictObject` / `z.looseObject` forms
 * that `prefer-strict-object` and `prefer-loose-object` require, leaving a
 * strict or loose schema with no passing spelling.
 */
const V4_LAYER: Linter.RulesRecord = {
  'zod/array-style': 'error',
  'zod/consistent-object-schema-type': ['error', { allow: ['object', 'strictObject', 'looseObject'] }],
  'zod/no-native-enum': 'error',
  'zod/no-number-schema-with-finite': 'error',
  'zod/no-number-schema-with-int': 'error',
  'zod/no-number-schema-with-is-finite': 'error',
  'zod/no-number-schema-with-is-int': 'error',
  'zod/no-number-schema-with-safe': 'error',
  'zod/no-number-schema-with-step': 'error',
  'zod/no-promise-schema': 'error',
  'zod/no-schema-with-is-nullable': 'error',
  'zod/no-schema-with-is-optional': 'error',
  'zod/no-string-schema-with-uuid': 'error',
  'zod/no-transform-in-record-key': 'error',
  'zod/prefer-enum-over-literal-union': 'error',
  'zod/prefer-loose-object': 'error',
  'zod/prefer-meta': 'error',
  'zod/prefer-meta-last': 'error',
  'zod/prefer-strict-object': 'error',
  'zod/prefer-string-schema-with-trim': 'error',
  'zod/prefer-top-level-string-formats': 'error',
  'zod/prefer-trim-before-string-length-checks': 'error',
};

/**
 * ESLint config for projects using Zod. Opt-in (kept out of `withTypescript`):
 * spread after a base preset. Enables `eslint-plugin-zod`'s version-agnostic
 * correctness rules always; `version: 4` (default) additionally layers on the
 * v4 preference/deprecation rules.
 *
 * @param options - Zod major version (default 4) and extra rule overrides.
 * @returns A typescript-eslint flat-config array.
 */
export const withZod = ({ overrides, version = 4 }: WithZodOptions = {}): ConfigArray => {
  const rules: Linter.RulesRecord = {
    ...CORRECTNESS_CORE,
    ...(version === 4 ? V4_LAYER : {}),
    ...overrides,
  };

  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types incompatible with the pinned
  // @typescript-eslint/utils FlatConfig types. Runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    files: ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'],
    name: 'dabay6/zod',
    plugins: { zod: zodPlugin },
    rules,
  });
};
