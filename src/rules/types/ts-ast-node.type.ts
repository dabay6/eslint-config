/** Minimal shape of a TypeScript AST node as seen at rule runtime. */
export type TsAstNode = {
  id?: Id;
  members?: unknown[];
  parent: TsAstNode | null;
  type: string;
  typeAnnotation?: TsAstNode;
};

/** Shape of `id` in {@link TsAstNode}. */
type Id = { name?: string };
