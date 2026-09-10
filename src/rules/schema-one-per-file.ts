import type { Rule } from 'eslint';

import { forEachSchemaExport } from './schema-exports.ts';

/**
 * A `.schema.ts` file may declare at most one Zod schema (rules/typescript.md
 * §Types — one schema, plus its inferred type, per file). Schemas are matched
 * by the dabay6 `Schema` naming suffix; the 2nd+ top-level exported `…Schema`
 * const is reported (whether exported inline or re-exported via a specifier).
 * The inferred `type` alias is not counted.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.schema.ts')) {
      return {};
    }

    let count = 0;

    return {
      ExportNamedDeclaration(node) {
        forEachSchemaExport(node, (_name, idNode) => {
          count += 1;

          if (count > 1) {
            context.report({ messageId: 'extraSchema', node: idNode });
          }
        });
      },
    };
  },
  meta: {
    docs: { description: 'A .schema.ts file may declare at most one Zod schema' },
    messages: {
      extraSchema: 'A `.schema.ts` file may declare at most one schema; move this schema to its own `.schema.ts` file.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
