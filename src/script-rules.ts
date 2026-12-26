import stylistic from '@stylistic/eslint-plugin';
import type { ESLint, Linter } from 'eslint';
import boundaries from 'eslint-plugin-boundaries';
import { rules as importXRules } from 'eslint-plugin-import-x';
import { rules as perfectionistRules } from 'eslint-plugin-perfectionist';
import pluginTailwind from 'eslint-plugin-tailwindcss';
import unicorn from 'eslint-plugin-unicorn';
import vue from 'eslint-plugin-vue';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import { plugin as tseslintPlugin } from 'typescript-eslint';

import { dabay6Plugin } from './plugin.ts';

/** The rules of each plugin a preset turns on, or lets `overrides` turn on, for every file, by plugin name. */
const PLUGIN_RULES: Record<string, object | undefined> = {
  '@stylistic': stylistic.rules,
  '@typescript-eslint': (tseslintPlugin as ESLint.Plugin).rules,
  boundaries: (boundaries as unknown as ESLint.Plugin).rules,
  dabay6: dabay6Plugin.rules,
  'import-x': importXRules,
  perfectionist: perfectionistRules,
  'react-refresh': { 'only-export-components': undefined },
  tailwindcss: pluginTailwind.rules,
  unicorn: unicorn.rules,
  vue: vue.rules,
};

/**
 * Turns off every script rule the presets can turn on for all files. For files in another ESLint
 * language, such as HTML, where ESLint stops with an error on a rule that supports only JavaScript.
 *
 * @returns A rules record with each rule `off`
 */
export const scriptRulesOff = (): Linter.RulesRecord => {
  const pluginRules = Object.entries(PLUGIN_RULES).flatMap(([plugin, rules = {}]) => {
    return Object.keys(rules).map((rule) => {
      return `${plugin}/${rule}`;
    });
  });

  return Object.fromEntries(
    // `configs.all` of @eslint/js leaves out the deprecated core rules, which `overrides` can turn on.
    // `builtinRules` is marked deprecated only as an unsupported API; nothing else lists every core rule.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    [...builtinRules.keys(), ...pluginRules].map((rule) => {
      return [rule, 'off'] as const;
    })
  );
};
