import type { Rule } from 'eslint';

import { hasJsDoc, isDocumentableFunction, isPublic } from './jsdoc-classify.ts';

/**
 * Require a JSDoc block comment on every public (exported or non-private
 * class method) documentable function. Fires with `messageId: 'missingPublic'`.
 *
 * "Documentable" covers: top-level `FunctionDeclaration`, class
 * `MethodDefinition` (method/constructor), and top-level `VariableDeclarator`
 * or class `PropertyDefinition` whose init/value is an arrow or function
 * expression. Getters/setters and object-shorthand methods are exempt.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const check = (node: Rule.Node) => {
      if (isDocumentableFunction(node) && isPublic(node) && !hasJsDoc(node, context.sourceCode)) {
        context.report({ messageId: 'missingPublic', node });
      }
    };

    return {
      // TSDeclareFunction (overload signatures) is intentionally not subscribed —
      // only the implementation signature needs a JSDoc.
      FunctionDeclaration: check,
      MethodDefinition: check,
      PropertyDefinition: check,
      VariableDeclarator: check,
    };
  },
  meta: {
    docs: {
      description: 'Public functions and class methods must have a JSDoc block comment',
    },
    messages: {
      missingPublic: 'Public function or method is missing a JSDoc block comment.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
