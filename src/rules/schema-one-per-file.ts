import type { Rule } from 'eslint';

import type { ExportDecl } from '@/rules/types/export-decl.type.ts';

/**
 * A `.schema.ts` file may declare at most one Zod schema (rules/typescript.md
 * §Types — one schema, plus its inferred type, per file). Schemas are matched
 * by the HSP `Schema` naming suffix; the 2nd+ top-level exported `…Schema`
 * const is reported. The inferred `type` alias is not counted.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.schema.ts')) {
      return {};
    }

    let count = 0;

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        if (exportDecl.parent?.type !== 'Program' || exportDecl.declaration?.type !== 'VariableDeclaration') {
          return;
        }
        for (const declarator of exportDecl.declaration.declarations ?? []) {
          const name = declarator.id?.name;

          if (typeof name === 'string' && name.endsWith('Schema')) {
            count += 1;

            if (count > 1) {
              context.report({ messageId: 'extraSchema', node: declarator.id as unknown as Rule.Node });
            }
          }
        }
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
