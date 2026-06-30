import type { Rule } from 'eslint';

/**
 * An exported top-level type or interface must live in its own `.type.ts` file
 * (rules/typescript.md §Types — one type per file, in a types/ subfolder
 * relative to use). Reports an exported top-level `type`/`interface`
 * declaration in any non-exempt file.
 *
 * Two export forms are detected:
 *   1. Inline: `export type Foo = …` / `export interface Foo {}`
 *      (the declaration's parent is an ExportNamedDeclaration)
 *   2. Specifier: `type Foo = …; export type { Foo }` / `export { Foo }`
 *      (a local top-level declaration whose name appears as a specifier in a
 *      same-file ExportNamedDeclaration that has no `source`, i.e. not a
 *      re-export from another module)
 *
 * Exempt files: *.type.ts (the target), *.schema.ts (Zod z.infer allowance),
 * *.d.ts (ambient), *.props.ts (React props convention). Re-exports
 * (`export type { X } from …`) carry a `source` and are never reported, so
 * barrel files remain legal. Non-exported and non-top-level declarations are
 * out of scope.
 */
const rule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'An exported type or interface must live in its own .type.ts file',
    },
    schema: [],
    messages: {
      misplaced:
        "Exported type '{{name}}' must live in its own .type.ts file; move it to a types/ subfolder relative to use.",
    },
  },
  create(context) {
    const filename = context.filename;

    if (
      filename.endsWith('.type.ts') ||
      filename.endsWith('.schema.ts') ||
      filename.endsWith('.d.ts') ||
      filename.endsWith('.props.ts')
    ) {
      return {};
    }

    /**
     * Collect top-level type/interface declaration names and the names that
     * are exported via a local (no-source) specifier list, then report any
     * intersection.
     */

    // eslint's Rule.Node union only covers estree nodes; TS-AST nodes arrive as `any` at runtime.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const topLevelDecls = new Map<string, any>();

    /** names exported via `export { X }` / `export type { X }` (no from-clause) */
    const specifierExportedNames = new Set<string>();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const visitDecl = (node: any) => {
      const parent = node.parent;

      // Form 1: `export type Foo = …` / `export interface Foo {}`
      if (parent?.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program') {
        context.report({ node, messageId: 'misplaced', data: { name: node.id?.name ?? 'type' } });
        return;
      }

      // Track top-level declarations for Form 2 detection
      if (parent?.type === 'Program') {
        const name = node.id?.name;
        if (name) topLevelDecls.set(name, node);
      }
    };

    return {
      TSTypeAliasDeclaration: visitDecl,
      TSInterfaceDeclaration: visitDecl,

      // Form 2: `export type { Foo }` / `export { Foo }` with no `from` clause
      ExportNamedDeclaration(node) {
        if (node.source != null) return; // has a from-clause → re-export, skip
        if (node.declaration != null) return; // inline declaration → handled by visitDecl

        for (const specifier of node.specifiers) {
          // specifier.local is an Identifier at runtime; cast to access `.name`
          const name = (specifier.local as unknown as { name: string }).name;
          specifierExportedNames.add(name);
        }
      },

      // After the whole program is visited, report Form 2 violations
      'Program:exit'() {
        for (const [name, declNode] of topLevelDecls) {
          if (specifierExportedNames.has(name)) {
            context.report({ node: declNode, messageId: 'misplaced', data: { name } });
          }
        }
      },
    };
  },
};

export default rule;
