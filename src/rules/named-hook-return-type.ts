import type { Rule } from 'eslint';

/** Minimal shape of a function node's return-type annotation at rule runtime. */
type FnNode = { returnType?: { typeAnnotation?: { type?: string } } };

const isHookName = (name: string | undefined): boolean => {
  return typeof name === 'string' && /^use[A-Z]/.test(name);
};

/**
 * A React hook's return type must be a named type, not an inline object literal
 * (rules/react.md §Hook Return Types). Fires when a `useX` function's
 * return-type annotation is an inline `TSTypeLiteral`. Missing annotations are
 * not flagged.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const checkInlineReturn = (node: Rule.Node) => {
      const returnType = (node as unknown as FnNode).returnType;

      if (returnType?.typeAnnotation?.type === 'TSTypeLiteral') {
        context.report({ messageId: 'inlineHookReturn', node });
      }
    };

    return {
      'VariableDeclarator > ArrowFunctionExpression, VariableDeclarator > FunctionExpression'(node: Rule.Node) {
        const parent = (node as unknown as { parent?: { id?: { name?: string } } }).parent;

        if (isHookName(parent?.id?.name)) {
          checkInlineReturn(node);
        }
      },
      FunctionDeclaration(node) {
        const name = (node as unknown as { id?: { name?: string } }).id?.name;

        if (isHookName(name)) {
          checkInlineReturn(node);
        }
      },
    };
  },
  meta: {
    docs: { description: "A hook's return type must be a named type, not an inline object literal" },
    messages: {
      inlineHookReturn:
        "A hook's return type must be a named type in its own .type.ts file, not an inline object literal.",
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
