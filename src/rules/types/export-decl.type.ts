import type { ExportSpecifier } from './export-specifier.type.ts';
import type { VarDeclarator } from './var-declarator.type.ts';

/** Minimal shape of an `ExportNamedDeclaration` at rule runtime. */
export type ExportDecl = {
  declaration?: Declaration;
  parent?: Parent;
  /** Present only on a `from`-clause re-export; checked for presence, never read. */
  source?: unknown;
  specifiers?: ExportSpecifier[];
};

/** Shape of `declaration` in {@link ExportDecl}. */
type Declaration = { declarations?: VarDeclarator[]; type?: string };

/** Shape of `parent` in {@link ExportDecl}. */
type Parent = { type?: string };
