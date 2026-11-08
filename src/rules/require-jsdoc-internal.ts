import type { Rule } from 'eslint';

import { isDeclarationFile } from './declaration-file.ts';
import {
  hasJsDoc,
  isDocumentableDeclaration,
  isDocumentableFunction,
  isPublic,
  isSchemaConst,
} from './jsdoc-classify.ts';

/**
 * Require a JSDoc block comment on every internal (non-exported, or
 * private/protected class method) documentable function, type, interface,
 * schema, or plain top-level const/variable. Fires with
 * `messageId: 'missingInternal'`.
 *
 * "Documentable" covers: top-level `FunctionDeclaration`, class
 * `MethodDefinition` (method/constructor), top-level `VariableDeclarator`
 * or class `PropertyDefinition` whose init/value is an arrow or function
 * expression, non-exported top-level `TSTypeAliasDeclaration` /
 * `TSInterfaceDeclaration`, non-exported top-level `…Schema` consts, and
 * ALL plain (non-schema) top-level consts/variables regardless of export.
 * Getters/setters and object-shorthand methods are exempt.
 */
const rule: Rule.RuleModule = {
  create(context) {
    // Ambient declaration files carry vendor/global type shims we don't own; do not
    // require JSDoc there (consistent with no-type-outside-type-file / no-inline-object-type).
    if (isDeclarationFile(context.filename)) {
      return {};
    }

    const check = (node: Rule.Node) => {
      if (hasJsDoc(node, context.sourceCode)) {
        return;
      }

      // Functions/methods: internal = not public (existing behavior).
      if (isDocumentableFunction(node)) {
        if (!isPublic(node)) {
          context.report({ messageId: 'missingInternal', node });
        }

        return;
      }

      if (!isDocumentableDeclaration(node)) {
        return;
      }

      const nodeType = node.type as string;
      const isTypeOrInterface = nodeType === 'TSTypeAliasDeclaration' || nodeType === 'TSInterfaceDeclaration';

      // Types/interfaces/schemas: warn only when NOT exported (exported ones are
      // error-tier in require-jsdoc-public).
      if (isTypeOrInterface || isSchemaConst(node)) {
        if (!isPublic(node)) {
          context.report({ messageId: 'missingInternal', node });
        }

        return;
      }

      // Plain const/variable (non-schema, non-function): always warn.
      context.report({ messageId: 'missingInternal', node });
    };

    return {
      // TSDeclareFunction (overload signatures) is intentionally not subscribed —
      // only the implementation signature needs a JSDoc.
      FunctionDeclaration: check,
      MethodDefinition: check,
      PropertyDefinition: check,
      TSInterfaceDeclaration: check,
      TSTypeAliasDeclaration: check,
      VariableDeclarator: check,
    };
  },
  meta: {
    docs: {
      description:
        'Non-exported functions and methods, non-exported types, interfaces and `…Schema` consts, and plain ' +
        'top-level consts and variables must have a JSDoc block comment',
    },
    messages: {
      missingInternal: 'Internal function or method is missing a JSDoc block comment.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
