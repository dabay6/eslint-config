/** Minimal shape of a VariableDeclarator parent node at rule runtime. */
export type VarDeclParent = { parent?: Parent };

/** Shape of `id` in {@link Parent}. */
type Id = { name?: string };

/** Shape of `parent` in {@link VarDeclParent}. */
type Parent = { id?: Id };
