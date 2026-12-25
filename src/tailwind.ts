import pluginTailwind from 'eslint-plugin-tailwindcss';
import tseslint, { type ConfigArray } from 'typescript-eslint';

/**
 * The plugin's recommended config with the plugin itself put in by hand. The config loads it as
 * `../index`, which Bun resolves to `index.mjs`, an alpha of the next major version that the package
 * also carries and that lacks most of these rules.
 */
const recommended = [pluginTailwind.configs['flat/recommended']].flat().map((block) => {
  return block.plugins == null ? block : { ...block, plugins: { tailwindcss: pluginTailwind } };
});

/**
 * A custom ESLint configuration for projects that use Tailwind CSS.
 *
 * Kept separate from `withReact` because `eslint-plugin-tailwindcss` does not yet
 * have stable support for Tailwind v4 — only packages that actually use Tailwind
 * should opt in.
 */
export const withTailwind = (): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config(recommended, {
    name: 'dabay6/tailwind',
    rules: {
      'tailwindcss/no-custom-classname': 'off',
    },
  });
};
