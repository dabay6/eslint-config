/** Minimal shape of a TypeScript AST node as seen at rule runtime. */
export type TsAstNode = {
  id?: { name?: string };
  members?: unknown[];
  parent: TsAstNode | null;
  type: string;
  typeAnnotation?: TsAstNode;
};
