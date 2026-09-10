import type { ESLint } from 'eslint';

import type { withBase } from '@/base.ts';
import type { createBiomeCompat } from '@/biome-compat.ts';
import type { withHtml } from '@/html.ts';
import type { withInk } from '@/ink.ts';
import type { createDisableUnsafe } from '@/no-unsafe.ts';
import type { withPreact } from '@/preact.ts';
import type { withReact } from '@/react.ts';
import type { createRelaxTests } from '@/relax-tests.ts';
import type { withTailwind } from '@/tailwind.ts';
import type { withTypescript } from '@/typescript.ts';
import type { withZod } from '@/zod.ts';

/**
 * The dabay6 shared ESLint plugin's default-export shape: a standard
 * `ESLint.Plugin` whose loose `configs` index signature is replaced with
 * precisely-typed preset members. Each member carries JSDoc so `dabay6.configs.*`
 * autocompletes with documentation in consumer editors (the discoverability
 * requirement from the per-consumer configurability design).
 */
export type Dabay6Plugin = Omit<ESLint.Plugin, 'configs'> & {
  configs: Configs;
};

/** Shape of `configs` in {@link Dabay6Plugin}. */
type Configs = {
  /** JS/TS-agnostic base rules (import order, unicorn, stylistic, perfectionist). */
  base: ReturnType<typeof withBase>;
  /** Disables the `@stylistic` rules a formatter (Biome) owns. Spread after a preset. */
  biomeCompat: ReturnType<typeof createBiomeCompat>;
  /** Turns the `@typescript-eslint/no-unsafe-*` family off. Spread after a preset. */
  disableUnsafe: ReturnType<typeof createDisableUnsafe>;
  /** Opt-in: lints plain `.html` templates and `html` templates (htmx) with dabay6 attribute/correctness rules. */
  html: ReturnType<typeof withHtml>;
  /** Extends `typescript` with the shared JSX rules for Ink (React for the terminal). */
  ink: ReturnType<typeof withInk>;
  /** Extends `typescript` for Preact: shared JSX rules + DOM testing-library + fast-refresh hygiene. */
  preact: ReturnType<typeof withPreact>;
  /** Extends `typescript` with React, jest-dom, and testing-library rules. */
  react: ReturnType<typeof withReact>;
  /** Turns a fixed set of test-noisy rules off, scoped to test files. Spread after a preset. */
  relaxTests: ReturnType<typeof createRelaxTests>;
  /** Adds eslint-plugin-tailwindcss (opt-in; keep separate from React). */
  tailwind: ReturnType<typeof withTailwind>;
  /** Extends `base` with typed TypeScript rules and the dabay6 custom rules. */
  typescript: ReturnType<typeof withTypescript>;
  /** Adds eslint-plugin-zod correctness rules (+ v4 rules by default). Spread after a preset. */
  zod: ReturnType<typeof withZod>;
};
