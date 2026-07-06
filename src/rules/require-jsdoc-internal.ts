import type { Rule } from 'eslint';

import { hasJsDoc, isDocumentableFunction, isPublic } from './jsdoc-classify.ts';

/**
 * Require a JSDoc block comment on every internal (non-exported, or
 * private/protected class method) documentable function. Fires with
 * `messageId: 'missingInternal'`.
 *
 * "Documentable" covers: top-level `FunctionDeclaration`, class
 * `MethodDefinition` (method/constructor), and top-level `VariableDeclarator`
 * or class `PropertyDefinition` whose init/value is an arrow or function
 * expression. Getters/setters and object-shorthand methods are exempt.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const check = (node: Rule.Node) => {
      if (isDocumentableFunction(node) && !isPublic(node) && !hasJsDoc(node, context.sourceCode)) {
        context.report({ messageId: 'missingInternal', node });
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
      description: 'Internal functions and class methods must have a JSDoc block comment',
    },
    messages: {
      missingInternal: 'Internal function or method is missing a JSDoc block comment.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
