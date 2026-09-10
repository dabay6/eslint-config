/** Minimal shape of an `ImportDeclaration`'s specifier list at rule runtime. */
export type ImportSpecifiersNode = { specifiers?: ImportBinding[] };

/** The bound name itself. */
type BindingName = { name?: string };

/** One import specifier: only the local binding it introduces is needed. */
type ImportBinding = { local?: BindingName };
