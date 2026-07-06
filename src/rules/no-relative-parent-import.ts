import type { Rule } from 'eslint';
import type { Literal } from 'estree';

/**
 * Disallow static `../` parent-relative imports and re-exports.
 * Dynamic `import()` expressions are intentionally exempt as a bundler carve-out.
 */
const rule: Rule.RuleModule = {
  create(context) {
    function checkSource(node: Rule.Node, source: Literal | null | undefined) {
      if (
        source != null &&
        typeof source.value === 'string' &&
        (source.value === '..' || source.value.startsWith('../'))
      ) {
        context.report({ messageId: 'relativeParent', node });
      }
    }

    return {
      ExportAllDeclaration(node) {
        checkSource(node, node.source);
      },
      ExportNamedDeclaration(node) {
        checkSource(node, node.source);
      },
      ImportDeclaration(node) {
        checkSource(node, node.source);
      },
    };
  },
  meta: {
    docs: {
      description: 'Disallow static `../` parent-relative imports; use a configured path alias instead',
    },
    messages: {
      relativeParent: 'Use a configured path alias instead of a `../` parent import.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
