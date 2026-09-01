import type { ESLint } from 'eslint';
import boundaries from 'eslint-plugin-boundaries';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { BoundariesBlockOptions } from './types/boundaries-block-options.type.ts';

/**
 * Assemble the single `eslint-plugin-boundaries` flat-config block shared by
 * {@link withArchitecture} and {@link withModularity}: registers the plugin,
 * emits the `boundaries/*` settings, and wires the modern `boundaries/dependencies`
 * rule (default-disallow). The legacy `element-types`/`no-private` rules, array
 * selectors, and `${...}` templates are deliberately avoided — they emit
 * deprecation warnings on every lint run in eslint-plugin-boundaries v6.
 *
 * @param options - Block name, root dir, ignore patterns, and pre-built elements/rules.
 * @returns A typescript-eslint flat-config array containing one block.
 */
export const boundariesBlock = ({
  elements,
  ignore,
  name,
  resolverProject,
  rootDir,
  rules,
}: BoundariesBlockOptions): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    name,
    plugins: { boundaries: boundaries as unknown as ESLint.Plugin },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', rules }],
    },
    settings: {
      'boundaries/elements': elements,
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootDir,
      ...(resolverProject == null
        ? {}
        : { 'import/resolver': { typescript: { alwaysTryTypes: true, project: resolverProject } } }),
    },
  });
};
