import tseslint, { type ConfigArray } from 'typescript-eslint';

/**
 * The `@stylistic/*` rules a formatter (Biome) owns — indentation, quotes, line
 * width, spacing. Disabling these lets a Biome-formatted project stop fighting
 * the linter over formatting concerns. The boundary is cross-checked against
 * eslint-config-prettier's disabled-list (reference only — not a dependency, and
 * no Prettier support is implied).
 *
 * Intentionally kept ON (not disabled here): `@stylistic/spaced-comment`,
 * `@stylistic/padding-line-between-statements`,
 * `@stylistic/lines-between-class-members`, `@stylistic/no-floating-decimal`.
 */
export const BIOME_OWNED_STYLISTIC_RULES = [
  '@stylistic/arrow-parens',
  '@stylistic/arrow-spacing',
  '@stylistic/block-spacing',
  '@stylistic/dot-location',
  '@stylistic/eol-last',
  '@stylistic/function-call-argument-newline',
  '@stylistic/function-call-spacing',
  '@stylistic/implicit-arrow-linebreak',
  '@stylistic/indent',
  '@stylistic/linebreak-style',
  '@stylistic/max-len',
  '@stylistic/no-multi-spaces',
  '@stylistic/no-multiple-empty-lines',
  '@stylistic/quotes',
] as const;

/**
 * Builds a fresh flat-config block turning the Biome-owned `@stylistic` rules
 * off. Returns a new array each call so callers cannot accidentally mutate a
 * shared instance.
 *
 * Used internally by {@link biomeCompat} and by the `configs.biomeCompat`
 * plugin getter.
 */
export const createBiomeCompat = (): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    name: 'dabay6/biome-compat',
    rules: Object.fromEntries(
      BIOME_OWNED_STYLISTIC_RULES.map((rule) => {
        return [rule, 'off'] as const;
      })
    ),
  });
};

/**
 * A flat-config block turning the Biome-owned `@stylistic` rules off. Spread it
 * after the dabay6 presets (flat-config is last-wins) so a Biome-formatted project
 * does not hit unfixable formatting lint errors:
 *
 *   export default [...dabay6.configs.typescript, ...dabay6.configs.biomeCompat];
 */
export const biomeCompat: ConfigArray = createBiomeCompat();
