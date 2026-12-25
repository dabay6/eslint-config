import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import vue from 'eslint-plugin-vue';
import tseslint, { parser as tsParser } from 'typescript-eslint';
import vueParser from 'vue-eslint-parser';

import type { NamedImportGroup } from './types/named-import-group.type.ts';
import type { WithVueOptions } from './types/with-vue-options.type.ts';

import { dabay6Plugin } from './plugin.ts';
import { resolverProject } from './preset-resolver.ts';
import { IMPORT_X_LOADER, resolverKey } from './resolver-key.ts';
import { TEST_GLOBS } from './test-globs.ts';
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
  testFiles,
  tsconfigRootDir = process.cwd(),
  ...options
}: WithVueOptions = {}): FlatConfig.ConfigArray => {
  // tseslint.config() is deprecated in favor of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const configs = tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...VUE_GROUPS, ...namedGroups], testFiles, tsconfigRootDir }),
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
          [resolverKey(tsconfigRootDir, IMPORT_X_LOADER)]: {
            alwaysTryTypes: true,
            extensions: ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'],
            project: resolverProject(tsconfigRootDir),
          },
        },
      },
    },
    {
      files: ['**/*.vue'],
      // withTypescript scopes its rules block to `**/*.ts` and friends, so an SFC gets none
      // of the dabay6 conventions -- and `defineProps<{ … }>()` is exactly the generic
      // argument with an object shape that this rule exists to catch. Left unset, a `.vue`
      // is the one place in a consuming project where the convention is documented but
      // never enforced, and components quietly drift onto inline literals.
      //
      // Only this rule is lifted into the SFC block: `one-type-per-type-file` and the
      // folder rules have nothing to act on in a `.vue`. Nothing here can rewrite an SFC
      // either -- an `inline` report is never fixable in any file (its remedy is a whole
      // new `.type.ts`, which a fixer cannot create), and the `nested` fix that does exist
      // hoists only into a `.type.ts` / `.props.ts` / `.schema.ts`. So no autofix ever
      // splices a declaration into a `<script setup>`.
      // withTypescript's `dabay6/tests` block turns this rule off for `testFileGlobs`, and
      // this block lands after it -- so without these ignores it would re-enable the rule
      // at `error` for every SFC and silently defeat a consumer's `testFiles.globs`
      // opt-out, with no error to explain why. Mirrors typescript.ts's own
      // `[...TEST_GLOBS, ...(testFiles?.globs ?? [])]` so `test-globs.ts` stays the single
      // source of truth: stock TEST_GLOBS cannot match a `.vue` today, but it will keep
      // matching if it ever grows one.
      ignores: [...TEST_GLOBS, ...(testFiles?.globs ?? [])],
      name: 'dabay6/vue-typescript-conventions',
      // The plugin is registered on withTypescript's `**/*.ts` block, which does not match
      // an SFC; a flat-config block referencing `dabay6/*` has to carry the plugin itself.
      plugins: { dabay6: dabay6Plugin },
      rules: {
        'dabay6/no-inline-object-type': 'error',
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
