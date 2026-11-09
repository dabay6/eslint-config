import type { Rule } from 'eslint';
import type { Expression } from 'estree';

import type { ModuleSourceHolder } from '@/rules/types/module-source-holder.type.ts';
import type { SpecifierCheck } from '@/rules/types/specifier-check.type.ts';

/**
 * The text of a module specifier that is known without running the code: a string literal, or a
 * template literal with no expressions.
 *
 * @param node - The node in specifier position
 * @returns The specifier, or undefined when it is built at run time
 */
const staticSpecifier = (node: unknown): string | undefined => {
  const source = node as Expression | null | undefined;

  if (source?.type === 'Literal') {
    return typeof source.value === 'string' ? source.value : undefined;
  }

  if (source?.type === 'TemplateLiteral' && source.expressions.length === 0) {
    // `cooked` is null for an invalid escape sequence; normalise it to undefined (not static).
    return source.quasis[0]?.value.cooked ?? undefined;
  }

  return undefined;
};

/**
 * Visits every module reference a file makes: `import` and `export ... from` declarations (type-only
 * ones too), `import()`, a bare `require()` call, TypeScript's `import x = require('...')`, and
 * `import('...')` types. Each specifier known statically is passed to `check`; one built at run time
 * (a variable, a template literal with expressions) is skipped.
 *
 * @param check - Called with each specifier's node and text
 * @returns The rule listener to return from a rule's `create`
 */
export const moduleSpecifierVisitors = (check: SpecifierCheck): Rule.RuleListener => {
  /**
   * Passes a node's specifier to `check` when it is known statically.
   *
   * @param source - The node in specifier position
   */
  const visit = (source: unknown): void => {
    const specifier = staticSpecifier(source);

    if (specifier !== undefined) {
      check(source as Rule.Node, specifier);
    }
  };

  return {
    CallExpression(node) {
      if (node.callee.type === 'Identifier' && node.callee.name === 'require') {
        visit(node.arguments[0]);
      }
    },
    ExportAllDeclaration(node) {
      visit(node.source);
    },
    ExportNamedDeclaration(node) {
      visit(node.source);
    },
    ImportDeclaration(node) {
      visit(node.source);
    },
    ImportExpression(node) {
      visit(node.source);
    },
    TSExternalModuleReference(node: Rule.Node) {
      visit((node as unknown as ModuleSourceHolder).expression);
    },
    TSImportType(node: Rule.Node) {
      visit((node as unknown as ModuleSourceHolder).source);
    },
  };
};
