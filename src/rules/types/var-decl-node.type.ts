import type { VarDeclarator } from './var-declarator.type.ts';

/** Minimal shape of a top-level `VariableDeclaration` at rule runtime. */
export type VarDeclNode = {
  declarations?: VarDeclarator[];
  kind?: string;
  parent?: Parent;
};

/** The grandparent node: only its kind is needed. */
type GrandparentNode = { type?: string };

/** Shape of `parent` in {@link VarDeclNode}. */
type Parent = { parent?: GrandparentNode; type?: string };
