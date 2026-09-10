/** Minimal shape of a ConditionalExpression's branches at rule runtime. */
export type Ternary = { alternate?: BranchNode; consequent?: BranchNode };

/** Either branch of the conditional: only the node kind is needed. */
type BranchNode = { type?: string };
