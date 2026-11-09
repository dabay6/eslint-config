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
 * Require a JSDoc block comment on every public (exported or non-private
 * class method) documentable function, type, interface, or `…Schema` const.
 * Fires with `messageId: 'missingPublic'`.
 *
 * "Documentable" covers: top-level `FunctionDeclaration`, class
 * `MethodDefinition` (method/constructor), top-level `VariableDeclarator`
 * or class `PropertyDefinition` whose init/value is an arrow or function
 * expression, exported top-level `TSTypeAliasDeclaration` /
 * `TSInterfaceDeclaration`, and exported top-level `…Schema` consts.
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

      const publicFn = isDocumentableFunction(node) && isPublic(node);
      const nodeType = node.type as string;
      const isTypeOrInterface = nodeType === 'TSTypeAliasDeclaration' || nodeType === 'TSInterfaceDeclaration';
      const publicDecl =
        isDocumentableDeclaration(node) && isPublic(node) && (isTypeOrInterface || isSchemaConst(node));

      if (publicFn || publicDecl) {
        context.report({ messageId: 'missingPublic', node });
      }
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
        'Exported functions, public class methods, exported types and interfaces, and exported `…Schema` ' +
        'consts must have a JSDoc block comment',
    },
    messages: {
      missingPublic: 'Public function or method is missing a JSDoc block comment.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
