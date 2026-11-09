import type { Dabay6RulesPlugin } from './types/dabay6-rules-plugin.type.ts';

import descriptiveGenericName from './rules/descriptive-generic-name.ts';
import dtsInTypings from './rules/dts-in-typings.ts';
import { withDocsUrls } from './rules/helpers/with-docs-url.ts';
import hookNaming from './rules/hook-naming.ts';
import namedHookReturnType from './rules/named-hook-return-type.ts';
import noChildrenProp from './rules/no-children-prop.ts';
import noImportDist from './rules/no-import-dist.ts';
import noImportNodeModulesByPath from './rules/no-import-node-modules-by-path.ts';
import noInferredTypeFromPrivateSchema from './rules/no-inferred-type-from-private-schema.ts';
import noInlineObjectType from './rules/no-inline-object-type.ts';
import noJsxTernary from './rules/no-jsx-ternary.ts';
import noNamespace from './rules/no-namespace.ts';
import noRelativeParentImport from './rules/no-relative-parent-import.ts';
import noSchemaOutsideSchemaFile from './rules/no-schema-outside-schema-file.ts';
import noTypeOutsideTypeFile from './rules/no-type-outside-type-file.ts';
import noTypeSuffixInName from './rules/no-type-suffix-in-name.ts';
import noUnionMemberComment from './rules/no-union-member-comment.ts';
import oneTypePerTypeFile from './rules/one-type-per-type-file.ts';
import preferRelativeImport from './rules/prefer-relative-import.ts';
import propsNameSuffix from './rules/props-name-suffix.ts';
import requireJsdocInternal from './rules/require-jsdoc-internal.ts';
import requireJsdocPublic from './rules/require-jsdoc-public.ts';
import schemaFileInSchemasFolder from './rules/schema-file-in-schemas-folder.ts';
import schemaOnePerFile from './rules/schema-one-per-file.ts';
import typeFileInTypesFolder from './rules/type-file-in-types-folder.ts';

/**
 * The dabay6 custom-rules plugin (namespaced `dabay6/` by the configs). This is
 * the one plugin object the package hands out: every preset registers it, the
 * root entry attaches `configs` to it and default-exports it, and the
 * `@dabay6/eslint-config/plugin` entry default-exports it rules-only. Each
 * rule's `meta.docs.url` links to its doc, `src/rules/<rule>.md`.
 */
export const dabay6Plugin: Dabay6RulesPlugin = {
  meta: { name: '@dabay6/eslint-config' },
  rules: withDocsUrls({
    'descriptive-generic-name': descriptiveGenericName,
    'dts-in-typings': dtsInTypings,
    'hook-naming': hookNaming,
    'named-hook-return-type': namedHookReturnType,
    'no-children-prop': noChildrenProp,
    'no-import-dist': noImportDist,
    'no-import-node-modules-by-path': noImportNodeModulesByPath,
    'no-inferred-type-from-private-schema': noInferredTypeFromPrivateSchema,
    'no-inline-object-type': noInlineObjectType,
    'no-jsx-ternary': noJsxTernary,
    'no-namespace': noNamespace,
    'no-relative-parent-import': noRelativeParentImport,
    'no-schema-outside-schema-file': noSchemaOutsideSchemaFile,
    'no-type-outside-type-file': noTypeOutsideTypeFile,
    'no-type-suffix-in-name': noTypeSuffixInName,
    'no-union-member-comment': noUnionMemberComment,
    'one-type-per-type-file': oneTypePerTypeFile,
    'prefer-relative-import': preferRelativeImport,
    'props-name-suffix': propsNameSuffix,
    'require-jsdoc-internal': requireJsdocInternal,
    'require-jsdoc-public': requireJsdocPublic,
    'schema-file-in-schemas-folder': schemaFileInSchemasFolder,
    'schema-one-per-file': schemaOnePerFile,
    'type-file-in-types-folder': typeFileInTypesFolder,
  }),
};

export default dabay6Plugin;
