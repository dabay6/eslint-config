/** Minimal shape of a FunctionDeclaration node's id at rule runtime. */
export type FnDeclNode = { id?: Id };

/** Shape of `id` in {@link FnDeclNode}. */
type Id = { name?: string };
