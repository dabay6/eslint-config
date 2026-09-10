/** Minimal shape of a `TSInferType` node at rule runtime. */
export type InferTypeNode = { typeParameter?: InferredParam };

/** The introduced name itself. */
type InferredName = { name?: string };

/** The parameter an `infer` clause introduces. */
type InferredParam = { name?: InferredName };
