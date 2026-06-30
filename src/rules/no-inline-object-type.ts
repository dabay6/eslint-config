import type { Rule } from 'eslint';

/**
 * Disallow inline object type literals (`{ ... }`) used in type assertions
 * and generic type arguments. Every custom object shape must be a named type
 * in its own `.type.ts` file, imported with `import type`.
 */
const rule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow inline object type literals in type assertions and generic type arguments',
    },
    schema: [],
    messages: {
      inline:
        'Inline object type literal in {{position}}. Define a named type in its own .type.ts file and import it with `import type`.',
    },
  },
  create(context) {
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
      // eslint's Rule.Node union only covers estree nodes; TS-AST nodes arrive as `any` at runtime.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      TSTypeLiteral(node: any) {
        // Empty object types ({}) carry no custom shape — ignore them.
        if (node.members.length === 0) {
          return;
        }

        // Walk up through wrapper combinators to the effective context node.
        // A union/array/intersection in *declaration* position (e.g. a
        // `type X = { a } | { b }` alias body) lands on a TSTypeAliasDeclaration
        // and is correctly left unflagged.
        let current = node;
        let parent = current.parent;

        while (parent && WRAPPER_TYPES.has(parent.type)) {
          current = parent;
          parent = current.parent;
        }

        if (!parent) {
          return;
        }

        if (
          (parent.type === 'TSAsExpression' || parent.type === 'TSTypeAssertion') &&
          parent.typeAnnotation === current
        ) {
          context.report({ node, messageId: 'inline', data: { position: 'a type assertion' } });
          return;
        }

        if (parent.type === 'TSTypeParameterInstantiation') {
          context.report({
            node,
            messageId: 'inline',
            data: { position: 'a generic type argument' },
          });
        }
      },
    };
  },
};

export default rule;
