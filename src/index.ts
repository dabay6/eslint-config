import type { ESLint } from 'eslint';

import { withBase } from './base.ts';
import { createBiomeCompat } from './biome-compat.ts';
import { hspPlugin } from './plugin.ts';
import { withReact } from './react.ts';
import { withTailwind } from './tailwind.ts';
import { withTypescript } from './typescript.ts';

export { withBase } from './base.ts';
export { BIOME_OWNED_STYLISTIC_RULES, biomeCompat } from './biome-compat.ts';
export { withReact } from './react.ts';
export { withTailwind } from './tailwind.ts';
export type { NamedImportGroup } from './types/named-import-group.type.ts';
export type { WithBaseOptions } from './types/with-base-options.type.ts';
export type { WithReactOptions } from './types/with-react-options.type.ts';
export type { WithTypescriptOptions } from './types/with-typescript-options.type.ts';
export { withTypescript } from './typescript.ts';

/**
 * The HSP shared ESLint plugin: the three custom rules plus ready-to-spread
 * config presets. Presets are getters that call the factories with defaults
 * (cwd tsconfig + src derivation); use the named factory exports for
 * non-standard layouts or scoped import groups.
 */
// `as unknown as` is required: the configs getters return typescript-eslint's
// ConfigArray, whose FlatConfig.LanguageOptions lacks the index signature that
// @eslint/core's ESLint.Plugin['configs'] expects — a known cross-package type gap.
const plugin = {
  ...hspPlugin,
  configs: {
    get base() {
      return withBase();
    },
    get biomeCompat() {
      return createBiomeCompat();
    },
    get react() {
      return withReact();
    },
    get tailwind() {
      return withTailwind();
    },
    get typescript() {
      return withTypescript();
    },
  },
} as unknown as ESLint.Plugin;

export default plugin;
