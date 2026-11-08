import type { Rule } from 'eslint';

import type { ImportDeclShape } from './types/import-decl-shape.type.ts';

/**
 * Forbid namespace (`import * as X`) imports, EXCEPT type-only namespace
 * imports (`import type * as X`). A type-only namespace import is erased at
 * compile time — there is no runtime namespace object — so the rationale for
 * `no-namespace` does not apply. Replaces the stock `import-x/no-namespace`
 * (which has no type-import exemption) so the sanctioned `typeof import('x')`
 * form, expressed as `import type * as X` under `consistent-type-imports`,
 * does not require an `eslint-disable`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    return {
      ImportNamespaceSpecifier(node) {
        const parent = node.parent as unknown as ImportDeclShape;

        if (parent.importKind === 'type') {
          return;
        }
        context.report({ messageId: 'noNamespace', node });
      },
    };
  },
  meta: {
    docs: { description: 'Forbid namespace imports (`import * as X`), except type-only `import type * as X`' },
    messages: {
      noNamespace: 'Unexpected namespace import.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
