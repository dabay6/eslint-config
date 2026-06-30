import type { ESLint } from 'eslint';

import { withBase } from './base.ts';
import { hspPlugin } from './plugin.ts';
import { withReact } from './react.ts';
import { withTailwind } from './tailwind.ts';
import { withTypescript } from './typescript.ts';

export { withBase } from './base.ts';
export { withReact } from './react.ts';
export { withTailwind } from './tailwind.ts';
export { withTypescript } from './typescript.ts';
export type { NamedImportGroup } from './types/named-import-group.type.ts';
export type { WithBaseOptions } from './types/with-base-options.type.ts';
export type { WithReactOptions } from './types/with-react-options.type.ts';
export type { WithTypescriptOptions } from './types/with-typescript-options.type.ts';

/**
 * The HSP shared ESLint plugin: the three custom rules plus ready-to-spread
 * config presets. Presets are getters that call the factories with defaults
 * (cwd tsconfig + src derivation); use the named factory exports for
 * non-standard layouts or scoped import groups.
 */
const plugin = {
  ...hspPlugin,
  configs: {
    get base() {
      return withBase();
    },
    get typescript() {
      return withTypescript();
    },
    get react() {
      return withReact();
    },
    get tailwind() {
      return withTailwind();
    },
  },
} as unknown as ESLint.Plugin;

export default plugin;
