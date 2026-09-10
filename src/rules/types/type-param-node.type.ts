/** Minimal shape of a TSTypeParameter node at rule runtime. */
export type TypeParamNode = { name?: Name };

/** Shape of `name` in {@link TypeParamNode}. */
type Name = { name?: string };
