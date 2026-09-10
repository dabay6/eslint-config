/** Minimal shape of a function node's return-type annotation at rule runtime. */
export type FnNode = { returnType?: ReturnAnnotation };

/** The annotated return node: only its kind is needed. */
type AnnotatedNode = { type?: string };

/** The `returnType` payload: wraps the annotated return node. */
type ReturnAnnotation = { typeAnnotation?: AnnotatedNode };
