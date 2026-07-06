import type { Rule } from 'eslint';

import type { FnDeclNode } from '@/rules/types/fn-decl-node.type.ts';
import type { FnNode } from '@/rules/types/fn-node.type.ts';
import type { VarDeclParent } from '@/rules/types/var-decl-parent.type.ts';

/** Returns true when `name` matches the React hook naming convention (`useX…`). */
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
      inlineHookReturn: 'Hook return types must be named types, not inline object literals.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
