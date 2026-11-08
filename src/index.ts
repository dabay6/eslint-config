import type { Dabay6Plugin } from './types/dabay6-plugin.type.ts';

import { withBase } from './base.ts';
import { createBiomeCompat } from './biome-compat.ts';
import { withHtml } from './html.ts';
import { withInk } from './ink.ts';
import { createDisableUnsafe } from './no-unsafe.ts';
import { dabay6Plugin } from './plugin.ts';
import { withPreact } from './preact.ts';
import { withReact } from './react.ts';
import { createRelaxTests } from './relax-tests.ts';
import { withTailwind } from './tailwind.ts';
import { withTypescript } from './typescript.ts';
import { withZod } from './zod.ts';

export { DABAY6_ARCHITECTURE_LAYERS, withArchitecture } from './architecture.ts';
export { withBase } from './base.ts';
export { BIOME_OWNED_STYLISTIC_RULES, biomeCompat } from './biome-compat.ts';
export { withHtml } from './html.ts';
export { withInk } from './ink.ts';
export { withModularity } from './modularity.ts';
export { disableUnsafe, NO_UNSAFE_RULES } from './no-unsafe.ts';
export { withPreact } from './preact.ts';
export { withReact } from './react.ts';
export { relaxTests } from './relax-tests.ts';
export { withTailwind } from './tailwind.ts';
export type { LayerSpec } from './types/layer-spec.type.ts';
export type { NamedImportGroup } from './types/named-import-group.type.ts';
export type { WithArchitectureOptions } from './types/with-architecture-options.type.ts';
export type { WithBaseOptions } from './types/with-base-options.type.ts';
export type { WithHtmlOptions } from './types/with-html-options.type.ts';
export type { WithInkOptions } from './types/with-ink-options.type.ts';
export type { WithModularityOptions } from './types/with-modularity-options.type.ts';
export type { WithPreactOptions } from './types/with-preact-options.type.ts';
export type { WithReactOptions } from './types/with-react-options.type.ts';
export type { WithTypescriptOptions } from './types/with-typescript-options.type.ts';
export type { WithVueOptions } from './types/with-vue-options.type.ts';
export type { WithWorkspaceOptions } from './types/with-workspace-options.type.ts';
export type { WithZodOptions } from './types/with-zod-options.type.ts';
export { withTypescript } from './typescript.ts';
export { withVue } from './vue.ts';
export { withWorkspace } from './workspace.ts';
export { withZod } from './zod.ts';

/**
 * The ready-to-spread config presets. Kept as a standalone `const` so its
 * precise member types (and their JSDoc) survive into consumer editors via the
 * {@link Dabay6Plugin} type, so `dabay6.configs.<member>` autocompletes with docs.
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
  /** Opt-in: lints plain `.html` templates and `html` templates (htmx) with dabay6 attribute/correctness rules. */
  get html() {
    return withHtml();
  },
  /** Extends `typescript` with the shared JSX rules for Ink (React for the terminal). */
  get ink() {
    return withInk();
  },
  /** Extends `typescript` for Preact: shared JSX rules + DOM testing-library + fast-refresh hygiene. */
  get preact() {
    return withPreact();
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
  /** Extends `base` with typed TypeScript rules and the dabay6 custom rules. */
  get typescript() {
    return withTypescript();
  },
  /** Opt-in: adds eslint-plugin-zod correctness rules (+ v4 rules by default). Spread after a preset. */
  get zod() {
    return withZod();
  },
};

/**
 * The dabay6 shared ESLint plugin: the custom rules plus ready-to-spread config
 * presets. Presets are getters that call the factories with defaults (cwd
 * tsconfig + src derivation); use the named factory exports for non-standard
 * layouts or scoped import groups.
 */
// `configs` is attached to the one shared `dabay6Plugin`, never to a copy: the
// presets register that same object under `dabay6`, and ESLint rejects two
// different objects under one plugin name ("Cannot redefine plugin").
// Dabay6Plugin replaces ESLint.Plugin's loose `configs` index signature with the
// precise `configs` shape (built from the same factory ReturnTypes), so no cast
// is needed and each member keeps its type + JSDoc for consumer IntelliSense.
const plugin: Dabay6Plugin = Object.assign(dabay6Plugin, { configs });

// Hide `configs` from enumeration (spread, Object.keys, JSON, deep walkers).
// Each preset block holds this plugin, and each `configs` getter builds fresh
// preset blocks, so a walker that followed `configs` would never terminate.
// Redefining only `enumerable` keeps the writable/configurable the assign set.
Object.defineProperty(plugin, 'configs', { enumerable: false });

export default plugin;
