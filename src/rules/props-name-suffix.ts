import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';
import type { NamedDecl } from './types/named-decl.type.ts';
import type { ParentNode } from './types/parent-node.type.ts';

/**
 * In a `*.props.ts` file, a top-level exported `type` or `interface` name must
 * end in `Props` (rules/react.md §Props). Non-exported helper types are out of
 * scope. Checks both the direct export form (`export type X = …` /
 * `export interface X {}`) and the indirect specifier-list form (`type X = …;
 * export type { X };` / `type X = …; export { X };`). A specifier that
 * re-exports an *imported* name, or a `export { X } from '…'` barrel
 * re-export, has no matching local declaration in this file and is never
 * reported.
 */
const rule: Rule.RuleModule = {
  create(context) {
    if (!context.filename.endsWith('.props.ts')) {
      return {};
    }

    // Local top-level type/interface declarations, keyed by name.
    const localDecls = new Map<string, Rule.Node>();
    // Names exported directly at the declaration site: `export type X = …`.
    const directExports = new Set<string>();
    // Names re-exported via a specifier list; resolved against localDecls below.
    const specifierExports = new Set<string>();

    const visit = (node: Rule.Node) => {
      const parent = (node as unknown as ParentNode).parent;
      const name = (node as unknown as NamedDecl).id?.name;

      if (typeof name !== 'string') {
        return;
      }

      localDecls.set(name, node);

      // Top-level exported form: `export type X = …` / `export interface X {}`.
      if (parent?.type === 'ExportNamedDeclaration') {
        directExports.add(name);
      }
    };

    const check = (name: string, node: Rule.Node) => {
      if (!name.endsWith('Props')) {
        context.report({ data: { name }, messageId: 'notPropsSuffix', node });
      }
    };

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        // Only the top-level specifier-list form: `export { X };` /
        // `export type { X };`. Inline declarations are handled by the
        // direct-export path in `visit`; a `from`-clause re-export has no
        // local declaration in this file to check against.
        if (exportDecl.parent?.type !== 'Program' || exportDecl.declaration) {
          return;
        }

        for (const specifier of exportDecl.specifiers ?? []) {
          const name = specifier.local?.name;

          if (typeof name === 'string') {
            specifierExports.add(name);
          }
        }
      },
      'Program:exit'() {
        for (const [name, node] of localDecls) {
          if (directExports.has(name) || specifierExports.has(name)) {
            check(name, node);
          }
        }
      },
      TSInterfaceDeclaration: visit,
      TSTypeAliasDeclaration: visit,
    };
  },
  meta: {
    docs: { description: 'In a `*.props.ts` file, exported type and interface names must end in `Props`' },
    messages: {
      notPropsSuffix: 'Props type `{{name}}` must end in `Props`; rename it (e.g. `{{name}}Props`).',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
