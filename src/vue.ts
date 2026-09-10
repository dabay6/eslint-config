import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import vue from 'eslint-plugin-vue';
import path from 'node:path';
import tseslint, { parser as tsParser } from 'typescript-eslint';
import vueParser from 'vue-eslint-parser';

import type { NamedImportGroup } from './types/named-import-group.type.ts';
import type { WithVueOptions } from './types/with-vue-options.type.ts';

import { withTypescript } from './typescript.ts';

/** Leading import groups hoisting `vue` (and `vue/*`, `vue-router`, `pinia`) above other imports. */
const VUE_GROUPS: NamedImportGroup[] = [
  {
    name: 'vue',
    patterns: ['^vue$', '^vue/.+', '^vue-router$', '^pinia$'],
    position: 'leading',
  },
];

/**
 * ESLint preset for Vue 3 single-file components. Layers `eslint-plugin-vue`'s
 * flat/recommended over {@link withTypescript}, then restores `vue-eslint-parser`
 * for `.vue` files — see the comment on that block, which is the whole reason
 * this preset cannot be assembled by a consumer in the obvious order.
 *
 * Pair it with `@dabay6/biome-config`'s `vue` preset. Biome reads only an SFC's
 * `<script>` block, so everything about the `<template>` — including all
 * accessibility checking — comes from here and nowhere else.
 *
 * @param options - The same options as {@link withTypescript}, plus `allowSingleWordComponents`.
 * @returns A typescript-eslint flat-config array.
 */
export const withVue = ({
  allowSingleWordComponents = false,
  namedGroups = [],
  overrides,
  tsconfigRootDir = process.cwd(),
  ...options
}: WithVueOptions = {}): FlatConfig.ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const configs = tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...VUE_GROUPS, ...namedGroups], tsconfigRootDir }),
    ...vue.configs['flat/recommended'],
    {
      // This block looks redundant and is not. typescript-eslint's shared configs set
      // `languageOptions.parser` with NO `files` restriction, so they apply to *.vue too and,
      // coming before this block, would win the flat-config merge and replace vue-eslint-parser
      // as the top-level parser for SFCs. The failure is loud but badly misleading: every .vue
      // file is parsed as plain TypeScript and reports a generic syntax error at the first
      // `<template>` tag, which reads as "my Vue files are broken" rather than "my parser is
      // wrong". Restating the parser here, last, is what pins it.
      files: ['**/*.vue'],
      languageOptions: {
        parser: vueParser,
        parserOptions: {
          // Needed for type-aware rules to resolve an SFC at all: without it, TypeScript does
          // not consider .vue part of the program and every type-aware rule silently no-ops.
          extraFileExtensions: ['.vue'],
          parser: tsParser,
        },
      },
      name: 'dabay6/vue-sfc-parser',
      // withTypescript scopes its import-x resolver settings to `**/*.ts` and friends, so an
      // SFC would otherwise get no resolver at all and fall back to plain Node resolution.
      // That fails on everything an app actually imports -- a `@/…` tsconfig path alias, and a
      // sibling `./thing.vue` -- and reports it as `import-x/no-unresolved`, which reads as
      // "this import is wrong" when the import is fine and the resolver was never configured.
      //
      // `.vue` has to be in `extensions` as well as the settings being applied here: importing
      // `@/components/app-input.vue` resolves only if the resolver is willing to consider that
      // extension.
      settings: {
        'import-x/resolver': {
          typescript: {
            alwaysTryTypes: true,
            extensions: ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'],
            project: path.join(tsconfigRootDir, 'tsconfig.json'),
          },
        },
      },
    }
  );

  if (allowSingleWordComponents) {
    configs.push({
      name: 'dabay6/vue-single-word-components',
      rules: {
        'vue/multi-word-component-names': 'off',
      },
    });
  }

  if (overrides) {
    // Final block: withVue owns `dabay6/overrides` (not passed down to withTypescript).
    configs.push({ name: 'dabay6/overrides', rules: overrides });
  }

  return configs;
};
