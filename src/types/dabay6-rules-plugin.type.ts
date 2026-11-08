import type { ESLint } from 'eslint';

/**
 * The dabay6 plugin as the rules-only `@dabay6/eslint-config/plugin` entry
 * exposes it: an `ESLint.Plugin` whose `rules` is always present. It declares
 * no `configs`, because importing only `/plugin` does not load the presets.
 *
 * @see {@link Dabay6Plugin} for the root default export's type, with the presets
 */
export type Dabay6RulesPlugin = Omit<ESLint.Plugin, 'configs'> & Required<Pick<ESLint.Plugin, 'rules'>>;
