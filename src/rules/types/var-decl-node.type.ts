import type { VarDeclarator } from './var-declarator.type.ts';

/** Minimal shape of a top-level `VariableDeclaration` at rule runtime. */
export type VarDeclNode = {
  declarations?: VarDeclarator[];
  kind?: string;
  parent?: { parent?: { type?: string }; type?: string };
};
