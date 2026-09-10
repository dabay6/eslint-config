import tseslint, { type ConfigArray } from 'typescript-eslint';

/**
 * The `@typescript-eslint/no-unsafe-*` rule family (single source of truth,
 * mirroring `BIOME_OWNED_STYLISTIC_RULES`). Drives both the `unsafe` factory
 * option and the `disableUnsafe` appended block so they never drift apart.
 */
export const NO_UNSAFE_RULES = [
  '@typescript-eslint/no-unsafe-argument',
  '@typescript-eslint/no-unsafe-assignment',
  '@typescript-eslint/no-unsafe-call',
  '@typescript-eslint/no-unsafe-member-access',
  '@typescript-eslint/no-unsafe-return',
] as const;

/**
 * Builds a fresh flat-config block turning the `@typescript-eslint/no-unsafe-*`
 * family off. Returns a new array each call so callers cannot accidentally
 * mutate a shared instance.
 *
 * Used internally by {@link disableUnsafe} and by the `configs.disableUnsafe`
 * plugin getter.
 */
export const createDisableUnsafe = (): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    name: 'dabay6/disable-unsafe',
    rules: Object.fromEntries(
      NO_UNSAFE_RULES.map((rule) => {
        return [rule, 'off'] as const;
      })
    ),
  });
};

/**
 * A flat-config block turning the `@typescript-eslint/no-unsafe-*` family off —
 * the block form of the `unsafe: false` factory option, for preset (one-liner)
 * consumers. Spread it after a preset (flat-config is last-wins):
 *
 *   export default [...dabay6.configs.typescript, ...dabay6.configs.disableUnsafe];
 */
export const disableUnsafe: ConfigArray = createDisableUnsafe();
