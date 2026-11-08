import type { Rule } from 'eslint';

import type { JsxAttributeNode } from './types/jsx-attribute-node.type.ts';

/**
 * Do not pass `children` as a JSX prop (rules/react.md — nest children between
 * the tags instead). Fires on a `JSXAttribute` whose name is `children`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return {
      JSXAttribute(node: Rule.Node) {
        const attr = node as unknown as JsxAttributeNode;

        if (attr.name?.name === 'children') {
          context.report({ messageId: 'noChildrenProp', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'Do not pass `children` as a JSX prop; nest children between the tags instead' },
    messages: {
      noChildrenProp: 'Do not pass `children` as a JSX prop; nest children between the tags instead.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
