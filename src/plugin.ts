import type { ESLint } from 'eslint';

import descriptiveGenericName from './rules/descriptive-generic-name.ts';
import dtsInTypings from './rules/dts-in-typings.ts';
import namedHookReturnType from './rules/named-hook-return-type.ts';
import noExportedTypeOutsideTypeFile from './rules/no-exported-type-outside-type-file.ts';
import noInlineObjectType from './rules/no-inline-object-type.ts';
import noJsxTernary from './rules/no-jsx-ternary.ts';
import noTypeSuffixInName from './rules/no-type-suffix-in-name.ts';
import oneTypePerTypeFile from './rules/one-type-per-type-file.ts';
import schemaOnePerFile from './rules/schema-one-per-file.ts';

/** The HSP custom-rules plugin (namespaced `hsp/` by the configs). */
export const hspPlugin: ESLint.Plugin = {
  meta: { name: '@hsp-direct-llc/eslint-config' },
  rules: {
    'descriptive-generic-name': descriptiveGenericName,
    'dts-in-typings': dtsInTypings,
    'named-hook-return-type': namedHookReturnType,
    'no-exported-type-outside-type-file': noExportedTypeOutsideTypeFile,
    'no-inline-object-type': noInlineObjectType,
    'no-jsx-ternary': noJsxTernary,
    'no-type-suffix-in-name': noTypeSuffixInName,
    'one-type-per-type-file': oneTypePerTypeFile,
    'schema-one-per-file': schemaOnePerFile,
  },
};
