// eslint-plugin-tailwindcss v3 ships types only in lib/index.d.cts (no package exports map).
// This ambient declaration makes the default import resolvable under NodeNext.
declare module 'eslint-plugin-tailwindcss' {
  import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
  import type { RuleModule, RuleListener } from '@typescript-eslint/utils/ts-eslint';

  type RuleOptions = Record<string, unknown>;
  const plugin: {
    meta: { name: string; version: string };
    configs: {
      readonly recommended: FlatConfig.Config | FlatConfig.ConfigArray;
      readonly 'flat/recommended': FlatConfig.Config | FlatConfig.ConfigArray;
    };
    rules: Record<string, RuleModule<string, RuleOptions[], unknown, RuleListener>>;
  };
  export = plugin;
}
