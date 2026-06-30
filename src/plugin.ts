import type { ESLint } from 'eslint';

import noExportedTypeOutsideTypeFile from './rules/no-exported-type-outside-type-file.ts';
import noInlineObjectType from './rules/no-inline-object-type.ts';
import noTypeSuffixInName from './rules/no-type-suffix-in-name.ts';
import oneTypePerTypeFile from './rules/one-type-per-type-file.ts';

/** The HSP custom-rules plugin (namespaced `hsp/` by the configs). */
export const hspPlugin: ESLint.Plugin = {
  meta: { name: '@hsp-direct-llc/eslint-config' },
  rules: {
    'no-exported-type-outside-type-file': noExportedTypeOutsideTypeFile,
    'no-inline-object-type': noInlineObjectType,
    'no-type-suffix-in-name': noTypeSuffixInName,
    'one-type-per-type-file': oneTypePerTypeFile,
  },
};
