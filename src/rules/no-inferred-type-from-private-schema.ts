import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';
import type { TypeAliasNode } from './types/type-alias-node.type.ts';
import type { VarDeclNode } from './types/var-decl-node.type.ts';

/**
 * True when the alias is an inline `export type Foo = …` (parent is an
 * `ExportNamedDeclaration` directly under `Program`). A type alias exported later
 * via a specifier (`export { Foo }`) is intentionally NOT treated as exported —
 * under-reporting only; the dabay6 convention uses inline `export type`.
 */
const isExportedTypeAlias = (alias: TypeAliasNode): boolean => {
  return alias.parent?.type === 'ExportNamedDeclaration' && alias.parent.parent?.type === 'Program';
};

/**
 * True when a qualified-name method is one of Zod's type-inference members
 * (`z.infer` / `z.output` / `z.input`).
 */
const isZodInferMethod = (name?: string): boolean => {
  return name === 'infer' || name === 'output' || name === 'input';
};

/**
 * True when a type-alias annotation is `z.infer<typeof X>` (also `z.output` /
 * `z.input`) — i.e. a `TSTypeReference` to the qualified name `z.infer|output|input`
 * whose first type argument is a `typeof` query (`TSTypeQuery`). Only the first type
 * argument is checked; additional type arguments are not verified. Assumes the dabay6
 * convention `import { z } from 'zod'` (namespace `z`).
 */
const isZodInferReference = (annotation: TypeAliasNode['typeAnnotation']): boolean => {
  const typeName = annotation?.typeName;
  const isZodInfer =
    typeName?.type === 'TSQualifiedName' && typeName.left?.name === 'z' && isZodInferMethod(typeName.right?.name);

  if (annotation?.type !== 'TSTypeReference' || !isZodInfer) {
    return false;
  }

  return annotation.typeArguments?.params?.[0]?.type === 'TSTypeQuery';
};

/**
 * True when a `const` declaration is an inline `export const …` (parent is an
 * `ExportNamedDeclaration` directly under `Program`).
 */
const isInlineExportedConst = (decl: VarDeclNode): boolean => {
  return decl.parent?.type === 'ExportNamedDeclaration' && decl.parent.parent?.type === 'Program';
};

/**
 * True when a declaration is a top-level `const` — declared directly under
 * `Program`, or inline-exported (`export const …`) at the top level.
 */
const isTopLevelConstDeclaration = (decl: VarDeclNode): boolean => {
  if (decl.kind !== 'const') {
    return false;
  }

  return decl.parent?.type === 'Program' || isInlineExportedConst(decl);
};

/**
 * In a `.schema.ts` file, an exported type alias of the form
 * `z.infer<typeof X>` (also `z.output` / `z.input`) is reported when `X` is a
 * locally-declared const that is NOT exported. Combined with `schema-one-per-file`,
 * this enforces: an exported inferred type must come from the file's single
 * exported schema. Private helper schemas stay fully private — schema and type.
 *
 * Assumes the dabay6 convention `import { z } from 'zod'` (namespace `z`). Type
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

        if (!isExportedTypeAlias(alias)) {
          return;
        }

        if (!isZodInferReference(alias.typeAnnotation)) {
          return;
        }

        pending.push(node);
      },

      VariableDeclaration(node) {
        const decl = node as unknown as VarDeclNode;

        if (!isTopLevelConstDeclaration(decl)) {
          return;
        }

        const inlineExport = isInlineExportedConst(decl);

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
    docs: {
      description:
        'An exported type inferred from a Zod schema (`z.infer<typeof xSchema>`) must come from an exported schema',
    },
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
