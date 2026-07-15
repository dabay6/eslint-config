import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';
import type { TypeAliasNode } from './types/type-alias-node.type.ts';
import type { VarDeclNode } from './types/var-decl-node.type.ts';

/**
 * In a `.schema.ts` file, an exported type alias of the form
 * `z.infer<typeof X>` (also `z.output` / `z.input`) is reported when `X` is a
 * locally-declared const that is NOT exported. Combined with `schema-one-per-file`,
 * this enforces: an exported inferred type must come from the file's single
 * exported schema. Private helper schemas stay fully private — schema and type.
 *
 * Assumes the HSP convention `import { z } from 'zod'` (namespace `z`). Type
 * aliases referencing an imported or non-local identifier are out of scope.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.schema.ts')) {
      return {};
    }

    // name -> declared-and-inline-exported? (true only when `export const`)
    const declaredConsts = new Map<string, boolean>();
    // names exported via a specifier (`export { X }`), regardless of order.
    const specifierExports = new Set<string>();
    // exported TSTypeAliasDeclaration nodes whose value looks like
    // `z.infer<typeof X>`; re-checked at Program:exit since declaration order
    // between the schema and the type alias is not guaranteed.
    const pending: Rule.Node[] = [];

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        // Inline `export const …` is handled by the VariableDeclaration visitor.
        if (exportDecl.declaration != null) {
          return;
        }

        for (const specifier of exportDecl.specifiers ?? []) {
          const name = specifier.local?.name;

          if (name != null) {
            specifierExports.add(name);
          }
        }
      },

      'Program:exit'() {
        for (const aliasNode of pending) {
          const alias = aliasNode as unknown as TypeAliasNode;
          const schema = alias.typeAnnotation?.typeArguments?.params?.[0]?.exprName?.name;
          const name = alias.id?.name;

          if (schema == null || name == null) {
            continue;
          }

          const exported = declaredConsts.get(schema) === true || specifierExports.has(schema);

          // Only local consts are in scope; imported/global identifiers are skipped.
          if (declaredConsts.has(schema) && !exported) {
            context.report({
              data: { name, schema },
              messageId: 'privateSchemaType',
              node: alias.id as unknown as Rule.Node,
            });
          }
        }
      },

      TSTypeAliasDeclaration(node: Rule.Node) {
        const alias = node as unknown as TypeAliasNode;
        const parent = alias.parent;
        // Only inline `export type Foo = …` is treated as exported; a type alias exported
        // later via a specifier (`export { Foo }`) is intentionally not detected — under-reporting
        // only, and the HSP convention uses inline `export type`.
        const exportedAlias = parent?.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program';

        if (!exportedAlias) {
          return;
        }

        const annotation = alias.typeAnnotation;
        const typeName = annotation?.typeName;
        const method = typeName?.right?.name;
        const isZodInfer =
          typeName?.type === 'TSQualifiedName' &&
          typeName.left?.name === 'z' &&
          (method === 'infer' || method === 'output' || method === 'input');

        if (annotation?.type !== 'TSTypeReference' || !isZodInfer) {
          return;
        }

        const arg = annotation.typeArguments?.params?.[0];

        if (arg?.type !== 'TSTypeQuery') {
          return;
        }

        pending.push(node);
      },

      VariableDeclaration(node) {
        const decl = node as unknown as VarDeclNode;

        if (decl.kind !== 'const') {
          return;
        }

        const parentType = decl.parent?.type;
        const inlineExport = parentType === 'ExportNamedDeclaration' && decl.parent?.parent?.type === 'Program';
        const topLevel = parentType === 'Program' || inlineExport;

        if (!topLevel) {
          return;
        }

        for (const declarator of decl.declarations ?? []) {
          const name = declarator.id?.name;

          if (name != null) {
            declaredConsts.set(name, inlineExport);
          }
        }
      },
    };
  },
  meta: {
    docs: { description: 'An exported inferred type must come from an exported schema' },
    messages: {
      privateSchemaType:
        'Exported type `{{name}}` is inferred from schema `{{schema}}`, which is not exported. Export the ' +
        'schema (moving it to its own `.schema.ts` file) or drop the type export.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
