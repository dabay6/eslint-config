import pluginTailwind from 'eslint-plugin-tailwindcss';
import tseslint from 'typescript-eslint';

/**
 * A custom ESLint configuration for projects that use Tailwind CSS.
 *
 * Kept separate from `withReact` because `eslint-plugin-tailwindcss` does not yet
 * have stable support for Tailwind v4 — only packages that actually use Tailwind
 * should opt in.
 */
export const withTailwind = () => {
  return tseslint.config(pluginTailwind.configs['flat/recommended'], {
    name: 'hsp/tailwind',
    rules: {
      'tailwindcss/no-custom-classname': 'off',
    },
  });
};
