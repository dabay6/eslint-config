import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';
import type { InitNode } from './types/init-node.type.ts';
import type { NamedDecl } from './types/named-decl.type.ts';
import type { ParentNode } from './types/parent-node.type.ts';

import { isHookName } from './hook-name.ts';

/** Returns the final path segment (basename) of a filename. */
const basename = (filename: string): string => {
  const segments = filename.split(/[/\\]/);

  return segments[segments.length - 1] ?? '';
};

/** True when a `FunctionDeclaration`'s parent is an export declaration. */
const isFnExported = (node: Rule.Node): boolean => {
  const parent = (node as unknown as ParentNode).parent;

  return parent?.type === 'ExportNamedDeclaration' || parent?.type === 'ExportDefaultDeclaration';
};

/** True when a `VariableDeclarator`'s enclosing declaration is exported. */
const isVarExported = (node: Rule.Node): boolean => {
  const varDecl = (node as unknown as ParentNode).parent; // VariableDeclaration

  if (varDecl?.type !== 'VariableDeclaration') {
    return false;
  }

  return varDecl.parent?.type === 'ExportNamedDeclaration';
};

/** Matches a hook file suffix — `.hook.ts` or `.hook.tsx` (JSX-returning hooks). */
const HOOK_FILE = /\.hook\.tsx?$/;

/**
 * Hook file conventions (rules/react.md §Hooks), active only in `*.hook.ts` /
 * `*.hook.tsx` files:
 * - the filename stem (before `.hook.ts(x)`) must not start with the redundant
 *   `use` prefix — `useAuth.hook.ts` / `use-auth.hook.tsx` → `auth.hook.ts(x)`;
 *   the `.hook` suffix already marks the file as a hook. Stems that merely
 *   contain the letters `use` (`mouse.hook.ts`) are fine.
 * - every top-level exported function or arrow/function-const must be
 *   `use`-prefixed. Non-function exports (types, constants) are not checked.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!HOOK_FILE.test(filename)) {
      return {};
    }

    const stem = basename(filename).replace(HOOK_FILE, '');
    const filenameHasUsePrefix = /^use(?:-|[A-Z])/.test(stem);

    // A hook can be exported directly (`export function`/`export const`) or
    // re-exported by name (`function f() {}; export { f }`). Collect candidate
    // function/arrow declarations and the set of re-exported names, then evaluate
    // at Program:exit — a re-export specifier can appear after the declaration.
    const declarations: Rule.Node[] = [];
    const reexportedNames = new Set<string>();

    const declName = (node: Rule.Node): string | undefined => {
      return (node as unknown as NamedDecl).id?.name;
    };

    const isExported = (node: Rule.Node): boolean => {
      const name = declName(node);
      const isReexported = typeof name === 'string' && reexportedNames.has(name);

      return node.type === 'FunctionDeclaration'
        ? isFnExported(node) || isReexported
        : isVarExported(node) || isReexported;
    };

    return {
      ExportNamedDeclaration(node) {
        const exportDecl = node as unknown as ExportDecl;

        // Only specifier re-exports (`export { … }`); direct exports are detected
        // on the declaration itself via isFnExported / isVarExported.
        if (exportDecl.declaration) {
          return;
        }
        for (const specifier of exportDecl.specifiers ?? []) {
          if (typeof specifier.local?.name === 'string') {
            reexportedNames.add(specifier.local.name);
          }
        }
      },
      FunctionDeclaration(node) {
        declarations.push(node);
      },
      'Program:exit'(node) {
        if (filenameHasUsePrefix) {
          context.report({ messageId: 'filenameContainsUse', node });
        }
        for (const decl of declarations) {
          const name = declName(decl);

          if (isExported(decl) && !isHookName(name)) {
            context.report({ data: { name: name ?? '(anonymous)' }, messageId: 'exportNotUsePrefixed', node: decl });
          }
        }
      },
      VariableDeclarator(node) {
        const initType = (node as unknown as InitNode).init?.type;

        if (initType !== 'ArrowFunctionExpression' && initType !== 'FunctionExpression') {
          return;
        }

        declarations.push(node);
      },
    };
  },
  meta: {
    docs: {
      description:
        'A `*.hook.ts` filename must not start with the redundant `use` prefix, and exported hooks must be ' +
        '`use`-prefixed',
    },
    messages: {
      exportNotUsePrefixed: 'Exported hook `{{name}}` must be `use`-prefixed (e.g. `useAuth`).',
      filenameContainsUse:
        'A `.hook.ts(x)` filename must not start with the redundant `use` prefix; drop it (e.g. `auth.hook.ts`).',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
