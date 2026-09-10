/** Minimal shape of a variable declarator inside an export declaration at rule runtime. */
export type VarDeclarator = { id?: Id; type?: string };

/** Shape of `id` in {@link VarDeclarator}. */
type Id = { name?: string };
