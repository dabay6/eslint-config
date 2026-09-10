/** Minimal shape of a named TS declaration node at rule runtime. */
export type NamedDecl = { id?: Id };

/** Shape of `id` in {@link NamedDecl}. */
type Id = { name?: string };
