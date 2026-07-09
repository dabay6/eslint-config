import type { ExportSpecifier } from './export-specifier.type.ts';
import type { VarDeclarator } from './var-declarator.type.ts';

/** Minimal shape of an `ExportNamedDeclaration` at rule runtime. */
export type ExportDecl = {
  declaration?: { declarations?: VarDeclarator[]; type?: string };
  parent?: { type?: string };
  specifiers?: ExportSpecifier[];
};
