import type { ESLint } from 'eslint';

import noExportedTypeOutsideTypeFile from './rules/no-exported-type-outside-type-file.ts';
import noInlineObjectType from './rules/no-inline-object-type.ts';
import oneTypePerTypeFile from './rules/one-type-per-type-file.ts';

/** The HSP custom-rules plugin (namespaced `hsp/` by the configs). */
export const hspPlugin: ESLint.Plugin = {
  meta: { name: '@hsp-direct-llc/eslint-config' },
  rules: {
    'no-exported-type-outside-type-file': noExportedTypeOutsideTypeFile,
    'no-inline-object-type': noInlineObjectType,
    'one-type-per-type-file': oneTypePerTypeFile,
  },
};
