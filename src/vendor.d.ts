// eslint-plugin-tailwindcss v3 ships types only in lib/index.d.cts (no package exports map).
// This ambient declaration makes the default import resolvable under NodeNext.
declare module 'eslint-plugin-tailwindcss' {
  import type { FlatConfig, RuleModule } from '@typescript-eslint/utils/ts-eslint';

  type RuleOptions = Record<string, unknown>;
  const plugin: {
    configs: {
      readonly 'flat/recommended': FlatConfig.Config | FlatConfig.ConfigArray;
      readonly recommended: FlatConfig.Config | FlatConfig.ConfigArray;
    };
    meta: { name: string; version: string };
    rules: Record<string, RuleModule<string, RuleOptions[]>>;
  };
  export = plugin;
}
