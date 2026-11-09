import type { Rule } from 'eslint';

import { forEachSchemaExport } from './schema-exports.ts';

/**
 * A Zod schema const (matched by the `Schema` naming suffix) must live in its
 * own `*.schema.ts` file (rules/typescript.md §Types). The inverse of
 * `schema-one-per-file`: in any non-`.schema.ts` file, a top-level exported
 * `…Schema` const is reported — whether exported inline or re-exported via an
 * `export { … }` specifier. Non-exported consts are out of scope, matching how
 * `schema-one-per-file` counts only exported schemas.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (context.filename.endsWith('.schema.ts')) {
      return {};
    }

    return {
      ExportNamedDeclaration(node) {
        forEachSchemaExport(node, (name, idNode) => {
          context.report({ data: { name }, messageId: 'misplacedSchema', node: idNode });
        });
      },
    };
  },
  meta: {
    docs: { description: 'A Zod `…Schema` const must live in its own `*.schema.ts` file' },
    messages: {
      misplacedSchema: 'Schema `{{name}}` must live in its own `.schema.ts` file; move it there.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
