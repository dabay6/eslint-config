import type { Rule } from 'eslint';

import type { TsAstNode } from './types/ts-ast-node.type.ts';

import { isDeclarationFile } from './declaration-file.ts';

/** Type-member signature node types — inline object shapes must not be flagged. */
const TYPE_MEMBER_PARENTS = new Set([
  'TSCallSignatureDeclaration',
  'TSConstructSignatureDeclaration',
  'TSIndexSignature',
  'TSMethodSignature',
  'TSPropertySignature',
]);

/**
 * Function-like value node types whose TSTypeAnnotation child is a return-type annotation.
 * TSFunctionType is intentionally excluded: it is a *type-level* construct (e.g.
 * `type F = () => { a: number }`) and its return position is not a value position.
 */
const FUNCTION_NODES = new Set(['ArrowFunctionExpression', 'FunctionDeclaration', 'FunctionExpression']);

/**
 * Disallow inline object type literals (`{ ... }`) used in type assertions,
 * generic type arguments, and type annotations (variable, parameter, return).
 * Every custom object shape must be a named type in its own `.type.ts` file,
 * imported with `import type`.
 *
 * Exempt: declaration files — `.d.ts`, `.d.mts`, `.d.cts` (ambient/vendor
 * declarations legitimately carry inline shapes).
 * Exempt: type-member signature bodies (property shapes inside type/interface definitions).
 */
const rule: Rule.RuleModule = {
  create(context) {
    // Declaration files are ambient — inline shapes are legitimate there.
    if (isDeclarationFile(context.filename)) {
      return {};
    }

    // Transparent type combinators to look through: a literal wrapped in any of
    // these is still "in" whatever context wraps them, so `x as { … }[]` and
    // `x as { … } | undefined` must be caught, not just a literal whose
    // immediate parent is the assertion/generic node.
    const WRAPPER_TYPES = new Set([
      'TSArrayType',
      'TSIntersectionType',
      'TSParenthesizedType',
      'TSTupleType',
      'TSTypeOperator',
      'TSUnionType',
    ]);

    return {
      // eslint's Rule.Node union only covers estree nodes; TS-AST nodes arrive at runtime
      // with additional fields (members, parent, typeAnnotation, etc.).
      TSTypeLiteral(rawNode: Rule.Node) {
        const node = rawNode as unknown as TsAstNode;

        // Empty object types ({}) carry no custom shape — ignore them.
        if ((node.members?.length ?? 0) === 0) {
          return;
        }

        // Walk up through wrapper combinators to the effective context node.
        // A union/array/intersection in *declaration* position (e.g. a
        // `type X = { a } | { b }` alias body) lands on a TSTypeAliasDeclaration
        // and is correctly left unflagged.
        let current: TsAstNode = node;
        let parent = current.parent;

        while (parent !== null && WRAPPER_TYPES.has(parent.type)) {
          current = parent;
          parent = current.parent;
        }

        if (parent === null) {
          return;
        }

        if (
          (parent.type === 'TSAsExpression' || parent.type === 'TSTypeAssertion') &&
          parent.typeAnnotation === current
        ) {
          context.report({ data: { position: 'a type assertion' }, messageId: 'inline', node: rawNode });

          return;
        }

        if (parent.type === 'TSTypeParameterInstantiation') {
          context.report({
            data: { position: 'a generic type argument' },
            messageId: 'inline',
            node: rawNode,
          });

          return;
        }

        if (parent.type === 'TSTypeAnnotation') {
          // Only fire in value positions:
          // - parent of the annotation is an Identifier (variable / parameter),
          // - parent of the annotation is a destructuring pattern (destructured
          //   variable / parameter, e.g. `({ x }: { x: string }) => {}`),
          // - parent of the annotation is a function node (return type).
          // Do NOT fire when the annotation belongs to a type-member signature
          // (property shape inside a type alias or interface body).
          const annotationParent = parent.parent;

          if (annotationParent === null) {
            return;
          }

          if (TYPE_MEMBER_PARENTS.has(annotationParent.type)) {
            return;
          }

          if (
            annotationParent.type === 'Identifier' ||
            annotationParent.type === 'PropertyDefinition' ||
            annotationParent.type === 'ObjectPattern' ||
            annotationParent.type === 'ArrayPattern' ||
            annotationParent.type === 'RestElement' ||
            FUNCTION_NODES.has(annotationParent.type)
          ) {
            context.report({
              data: { position: 'a type annotation' },
              messageId: 'inline',
              node: rawNode,
            });
          }
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        'Disallow inline object type literals in type assertions, generic type arguments, and type annotations',
    },
    messages: {
      inline:
        'Inline object type literal in {{position}}. ' +
        'Define a named type in its own .type.ts file and import it with `import type`.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
