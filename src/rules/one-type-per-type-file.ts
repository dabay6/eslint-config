import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';
import type { TsAstNode } from './types/ts-ast-node.type.ts';

/**
 * A `.type.ts` file may *export* at most one top-level type or interface
 * (rules/typescript.md §Types — one type per file). The second and subsequent
 * exported declarations are reported.
 *
 * Non-exported declarations are unlimited: extracting a nested object shape into
 * a local helper type is exactly what `no-inline-object-type` asks for, so those
 * helpers must not themselves be an error.
 *
 * An export can be direct (`export type X = …` / `export interface X {}`) or
 * indirect via a specifier list (`type X = …; export { X };` / `export type {
 * X };`); both count toward the budget, so declarations are resolved against
 * specifier exports at `Program:exit` (`props-name-suffix.ts` does the same).
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.type.ts')) {
      return {};
    }

    // Top-level type/interface declarations, in source order. The name is
    // re-derived from each node at `Program:exit` rather than stored
    // alongside it, so this stays a plain node array — pairing it with a name
    // would need an inline object type, which this very rule's neighbor,
    // `no-inline-object-type`, disallows in a non-`.type.ts` file.
    const declarations: Rule.Node[] = [];
    // Names exported directly at the declaration site: `export type X = …`.
    const directExports = new Set<string>();
    // Names re-exported via a specifier list; resolved against declarations below.
    const specifierExports = new Set<string>();

    /** Record a top-level type declaration, noting whether it is exported in place. */
    const visit = (rawNode: Rule.Node) => {
      const node = rawNode as unknown as TsAstNode;
      const parent = node.parent;
      const name = node.id?.name;

      if (parent === null || typeof name !== 'string') {
        return;
      }

      // Only a top-level declaration can be reached by a top-level export
      // specifier at all — one nested in a function body has no module-scope
      // binding for `export { X }` to reference.
      const isTopLevel =
        parent.type === 'Program' ||
        (parent.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program') ||
        (parent.type === 'ExportDefaultDeclaration' && parent.parent?.type === 'Program');

      if (!isTopLevel) {
        return;
      }

      declarations.push(rawNode);

      // `export default interface Foo {}` / `export default type Foo = …` are
      // exported in place exactly as `export type Foo = …` is.
      if (parent.type === 'ExportNamedDeclaration' || parent.type === 'ExportDefaultDeclaration') {
        directExports.add(name);
      }
    };

    return {
      ExportNamedDeclaration(rawNode) {
        const node = rawNode as unknown as ExportDecl;

        // Only the top-level specifier-list form: `export { X };` / `export
        // type { X };`. An inline declaration is handled by the direct-export
        // path in `visit`; a `from`-clause re-export has no local declaration
        // in this file to resolve against.
        if (node.parent?.type !== 'Program' || node.declaration || node.source != null) {
          return;
        }

        for (const specifier of node.specifiers ?? []) {
          const name = specifier.local?.name;

          if (typeof name === 'string') {
            specifierExports.add(name);
          }
        }
      },
      'Program:exit'() {
        let count = 0;

        for (const node of declarations) {
          const name = (node as unknown as TsAstNode).id?.name;

          if (typeof name !== 'string' || (!directExports.has(name) && !specifierExports.has(name))) {
            continue;
          }

          count += 1;

          if (count > 1) {
            context.report({ messageId: 'extra', node });
          }
        }
      },
      TSInterfaceDeclaration: visit,
      TSTypeAliasDeclaration: visit,
    };
  },
  meta: {
    docs: {
      description: 'A `*.type.ts` file exports at most one type; non-exported helper types are unlimited',
    },
    messages: {
      extra:
        'A .type.ts file must export at most one type; move this declaration to its own .type.ts file, ' +
        'or stop exporting it if it is a local helper.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
