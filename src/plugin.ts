import type { ESLint } from 'eslint';

import descriptiveGenericName from './rules/descriptive-generic-name.ts';
import dtsInTypings from './rules/dts-in-typings.ts';
import namedHookReturnType from './rules/named-hook-return-type.ts';
import noInlineObjectType from './rules/no-inline-object-type.ts';
import noJsxTernary from './rules/no-jsx-ternary.ts';
import noRelativeParentImport from './rules/no-relative-parent-import.ts';
import noTypeOutsideTypeFile from './rules/no-type-outside-type-file.ts';
import noTypeSuffixInName from './rules/no-type-suffix-in-name.ts';
import oneTypePerTypeFile from './rules/one-type-per-type-file.ts';
import requireJsdocInternal from './rules/require-jsdoc-internal.ts';
import requireJsdocPublic from './rules/require-jsdoc-public.ts';
import schemaOnePerFile from './rules/schema-one-per-file.ts';

/** The HSP custom-rules plugin (namespaced `hsp/` by the configs). */
export const hspPlugin: ESLint.Plugin = {
  meta: { name: '@hsp-direct-llc/eslint-config' },
  rules: {
    'descriptive-generic-name': descriptiveGenericName,
    'dts-in-typings': dtsInTypings,
    'named-hook-return-type': namedHookReturnType,
    'no-inline-object-type': noInlineObjectType,
    'no-jsx-ternary': noJsxTernary,
    'no-relative-parent-import': noRelativeParentImport,
    'no-type-outside-type-file': noTypeOutsideTypeFile,
    'no-type-suffix-in-name': noTypeSuffixInName,
    'one-type-per-type-file': oneTypePerTypeFile,
    'require-jsdoc-internal': requireJsdocInternal,
    'require-jsdoc-public': requireJsdocPublic,
    'schema-one-per-file': schemaOnePerFile,
  },
};
