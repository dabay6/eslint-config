import type { Rule } from 'eslint';

import type { TsAstNode } from './types/ts-ast-node.type.ts';

import { isDeclarationFile } from './declaration-file.ts';

/**
 * Any top-level type or interface must live in its own `.type.ts` file
 * (rules/typescript.md §Types — one type per file, in a types/ subfolder
 * relative to use). Reports any top-level `type`/`interface` declaration
 * in any non-exempt file, whether exported or not.
 *
 * Exempt files: *.type.ts (the target), *.schema.ts (Zod z.infer allowance),
 * declaration files — *.d.ts / *.d.mts / *.d.cts (ambient), *.props.ts (React
 * props convention). Re-exports (`export type { X } from …`) carry a `source`
 * and are never reported, so barrel files remain legal. Non-top-level
 * declarations are out of scope.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (
      filename.endsWith('.type.ts') ||
      filename.endsWith('.schema.ts') ||
      isDeclarationFile(filename) ||
      filename.endsWith('.props.ts')
    ) {
      return {};
    }

    const visitDecl = (rawNode: Rule.Node) => {
      const node = rawNode as unknown as TsAstNode;
      const parent = node.parent;

      // Top-level: parent is Program, or parent is ExportNamedDeclaration whose
      // parent is Program (the `export type Foo = …` / `export interface Foo {}` form).
      const isTopLevel =
        parent?.type === 'Program' || (parent?.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program');

      if (isTopLevel) {
        context.report({ data: { name: node.id?.name ?? 'type' }, messageId: 'misplaced', node: rawNode });
      }
    };

    return {
      TSInterfaceDeclaration: visitDecl,

      TSTypeAliasDeclaration: visitDecl,
    };
  },
  meta: {
    docs: {
      description: 'Any top-level named type or interface must live in a `*.type.ts` file',
    },
    messages: {
      misplaced: 'Type `{{name}}` must live in its own .type.ts file; move it to a types/ subfolder relative to use.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
