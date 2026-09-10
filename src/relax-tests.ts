import tseslint, { type ConfigArray } from 'typescript-eslint';

import { NO_UNSAFE_RULES } from './no-unsafe.ts';
import { TEST_GLOBS } from './test-globs.ts';

/**
 * Builds a fresh test-glob-scoped flat-config block turning off a fixed,
 * documented set of rules that are noisy in tests — `id-length` and the
 * `@typescript-eslint/no-unsafe-*` family (shared with {@link NO_UNSAFE_RULES}).
 * Returns a new array each call so callers cannot accidentally mutate a shared
 * instance.
 *
 * Used internally by {@link relaxTests} and by the `configs.relaxTests` plugin
 * getter.
 */
export const createRelaxTests = (): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    files: TEST_GLOBS,
    name: 'dabay6/relax-tests',
    rules: {
      'id-length': 'off',
      ...Object.fromEntries(
        NO_UNSAFE_RULES.map((rule) => {
          return [rule, 'off'] as const;
        })
      ),
    },
  });
};

/**
 * A test-glob-scoped flat-config block turning off a fixed, documented set of
 * rules that are noisy in tests — `id-length` and the
 * `@typescript-eslint/no-unsafe-*` family (shared with {@link NO_UNSAFE_RULES}).
 * The zero-config, preset-consumer counterpart to the `testFiles` factory
 * option. Spread it after a preset (flat-config is last-wins):
 *
 *   export default [...dabay6.configs.typescript, ...dabay6.configs.relaxTests];
 */
export const relaxTests: ConfigArray = createRelaxTests();
