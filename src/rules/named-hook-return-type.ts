import type { Rule } from 'eslint';

/** Minimal shape of a FunctionDeclaration node's id at rule runtime. */
type FnDeclNode = { id?: { name?: string } };

/** Minimal shape of a function node's return-type annotation at rule runtime. */
type FnNode = { returnType?: { typeAnnotation?: { type?: string } } };

/** Minimal shape of a VariableDeclarator parent node at rule runtime. */
type VarDeclParent = { parent?: { id?: { name?: string } } };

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
      FunctionDeclaration(node) {
        const name = (node as unknown as FnDeclNode).id?.name;

        if (isHookName(name)) {
          checkInlineReturn(node);
        }
      },
      'VariableDeclarator > ArrowFunctionExpression, VariableDeclarator > FunctionExpression'(node: Rule.Node) {
        const parent = (node as unknown as VarDeclParent).parent;

        if (isHookName(parent?.id?.name)) {
          checkInlineReturn(node);
        }
      },
    };
  },
  meta: {
    docs: { description: 'Hook return types must be named types, not inline object literals' },
    messages: {
      inlineHookReturn: 'Hook return types must be named types in their own .type.ts file, not inline object literals.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
