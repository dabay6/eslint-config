import type { Rule } from 'eslint';

import type { ExportDecl } from './types/export-decl.type.ts';

/** True when a binding name is a Zod schema by the dabay6 `Schema` suffix convention. */
const isSchemaName = (name: string | undefined): name is string => {
  return typeof name === 'string' && name.endsWith('Schema');
};

/**
 * Invoke `report` for each top-level exported `…Schema` binding on an
 * `ExportNamedDeclaration` — both inline (`export const FooSchema = …`) and
 * specifier re-exports (`const FooSchema = …; export { FooSchema }`). The node
 * passed to `report` is the schema's identifier. Shared by `schema-one-per-file`
 * and `no-schema-outside-schema-file` so their export-walking logic can't drift.
 */
export const forEachSchemaExport = (node: Rule.Node, report: (name: string, idNode: Rule.Node) => void): void => {
  const exportDecl = node as unknown as ExportDecl;

  if (exportDecl.parent?.type !== 'Program') {
    return;
  }

  if (exportDecl.declaration?.type === 'VariableDeclaration') {
    for (const declarator of exportDecl.declaration.declarations ?? []) {
      const name = declarator.id?.name;

      if (isSchemaName(name)) {
        report(name, declarator.id as unknown as Rule.Node);
      }
    }

    return;
  }

  for (const specifier of exportDecl.specifiers ?? []) {
    const name = specifier.local?.name;

    if (isSchemaName(name)) {
      report(name, specifier.local as unknown as Rule.Node);
    }
  }
};
