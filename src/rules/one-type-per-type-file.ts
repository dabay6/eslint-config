import type { Rule } from 'eslint';

/** Minimal shape of a TypeScript AST node as seen at rule runtime. */
type TsAstNode = {
  parent: TsAstNode | null;
  type: string;
};

/**
 * A `.type.ts` file may declare at most one top-level type or interface
 * (rules/typescript.md §Types — one type per file). The second and subsequent
 * declarations are reported.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.type.ts')) {
      return {};
    }

    let count = 0;

    const isTopLevel = (rawNode: Rule.Node): boolean => {
      const node = rawNode as unknown as TsAstNode;
      const parent = node.parent;

      if (parent === null) {
        return false;
      }

      if (parent.type === 'Program') {
        return true;
      }

      return parent.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program';
    };

    const visit = (node: Rule.Node) => {
      if (!isTopLevel(node)) {
        return;
      }

      count += 1;

      if (count > 1) {
        context.report({ messageId: 'extra', node });
      }
    };

    return {
      TSInterfaceDeclaration: visit,
      TSTypeAliasDeclaration: visit,
    };
  },
  meta: {
    docs: {
      description: 'A .type.ts file may declare at most one type or interface',
    },
    messages: {
      extra:
        'A .type.ts file must declare exactly one type; move this declaration to its own .type.ts file.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
