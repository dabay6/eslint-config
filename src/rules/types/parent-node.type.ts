/** Minimal shape to walk ancestor nodes at rule runtime. */
export type ParentNode = { parent?: ParentNode | null; type?: string };
