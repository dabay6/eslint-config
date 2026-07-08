import type { HspPlugin } from './types/hsp-plugin.type.ts';

import { withBase } from './base.ts';
import { createBiomeCompat } from './biome-compat.ts';
import { createDisableUnsafe } from './no-unsafe.ts';
import { hspPlugin } from './plugin.ts';
import { withReact } from './react.ts';
import { createRelaxTests } from './relax-tests.ts';
import { withTailwind } from './tailwind.ts';
import { withTypescript } from './typescript.ts';

export { HSP_ARCHITECTURE_LAYERS, withArchitecture } from './architecture.ts';
export { withBase } from './base.ts';
export { BIOME_OWNED_STYLISTIC_RULES, biomeCompat } from './biome-compat.ts';
export { withModularity } from './modularity.ts';
export { disableUnsafe, NO_UNSAFE_RULES } from './no-unsafe.ts';
export { withReact } from './react.ts';
export { relaxTests } from './relax-tests.ts';
export { withTailwind } from './tailwind.ts';
export type { LayerSpec } from './types/layer-spec.type.ts';
export type { NamedImportGroup } from './types/named-import-group.type.ts';
export type { WithArchitectureOptions } from './types/with-architecture-options.type.ts';
export type { WithBaseOptions } from './types/with-base-options.type.ts';
export type { WithModularityOptions } from './types/with-modularity-options.type.ts';
export type { WithReactOptions } from './types/with-react-options.type.ts';
export type { WithTypescriptOptions } from './types/with-typescript-options.type.ts';
export { withTypescript } from './typescript.ts';

/**
 * The ready-to-spread config presets. Kept as a standalone `const` so its
 * precise member types (and their JSDoc) survive into consumer editors via the
 * {@link HspPlugin} type, so `hsp.configs.<member>` autocompletes with docs.
 */
const configs = {
  /** JS/TS-agnostic base rules (import order, unicorn, stylistic, perfectionist). */
  get base() {
    return withBase();
  },
  /** Disables the `@stylistic` rules a formatter (Biome) owns. Spread after a preset. */
  get biomeCompat() {
    return createBiomeCompat();
  },
  /** Turns the `@typescript-eslint/no-unsafe-*` family off. Spread after a preset. */
  get disableUnsafe() {
    return createDisableUnsafe();
  },
  /** Extends `typescript` with React, jest-dom, and testing-library rules. */
  get react() {
    return withReact();
  },
  /** Turns a fixed set of test-noisy rules off, scoped to test files. Spread after a preset. */
  get relaxTests() {
    return createRelaxTests();
  },
  /** Adds eslint-plugin-tailwindcss (opt-in; keep separate from React). */
  get tailwind() {
    return withTailwind();
  },
  /** Extends `base` with typed TypeScript rules and the HSP custom rules. */
  get typescript() {
    return withTypescript();
  },
};

/**
 * The HSP shared ESLint plugin: the custom rules plus ready-to-spread config
 * presets. Presets are getters that call the factories with defaults (cwd
 * tsconfig + src derivation); use the named factory exports for non-standard
 * layouts or scoped import groups.
 */
// HspPlugin replaces ESLint.Plugin's loose `configs` index signature with the
// precise `configs` shape (built from the same factory ReturnTypes), so no cast
// is needed and each member keeps its type + JSDoc for consumer IntelliSense.
const plugin: HspPlugin = {
  ...hspPlugin,
  configs,
};

export default plugin;
