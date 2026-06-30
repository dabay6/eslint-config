import type { Rule } from 'eslint';

/**
 * A `.type.ts` file may declare at most one top-level type or interface
 * (rules/typescript.md §Types — one type per file). The second and subsequent
 * declarations are reported.
 */
const rule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'A .type.ts file may declare at most one type or interface',
    },
    schema: [],
    messages: {
      extra:
        'A .type.ts file must declare exactly one type; move this declaration to its own .type.ts file.',
    },
  },
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.type.ts')) {
      return {};
    }

    let count = 0;

    // eslint's Rule.Node union only covers estree nodes; TS-AST nodes arrive as `any` at runtime.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const isTopLevel = (node: any) => {
      const parent = node.parent;

      if (!parent) {
        return false;
      }

      if (parent.type === 'Program') {
        return true;
      }

      return parent.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program';
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const visit = (node: any) => {
      if (!isTopLevel(node)) {
        return;
      }

      count += 1;

      if (count > 1) {
        context.report({ node, messageId: 'extra' });
      }
    };

    return {
      TSTypeAliasDeclaration: visit,
      TSInterfaceDeclaration: visit,
    };
  },
};

export default rule;
