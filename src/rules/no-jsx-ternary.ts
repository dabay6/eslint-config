import type { Rule } from 'eslint';

/** Minimal shape of a ConditionalExpression's branches at rule runtime. */
type Ternary = { alternate?: { type?: string }; consequent?: { type?: string } };

/**
 * Do not use a ternary to render JSX (rules/react.md "No Ternaries for JSX
 * Rendering" — use a renderX function with `if` guards). Fires when either
 * branch is a JSXElement/JSXFragment; ternaries producing string/primitive
 * values are allowed.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const isJsx = (branch: { type?: string } | undefined): boolean => {
      return branch?.type === 'JSXElement' || branch?.type === 'JSXFragment';
    };

    return {
      ConditionalExpression(node) {
        const ternary = node as unknown as Ternary;

        if (isJsx(ternary.consequent) || isJsx(ternary.alternate)) {
          context.report({ messageId: 'jsxTernary', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'Do not use a ternary to conditionally render JSX' },
    messages: {
      jsxTernary: 'Do not use a ternary to render JSX; use a renderX function with if guards instead.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
