/** Minimal shape of a `TSTypeAliasDeclaration` whose value may be `z.infer<typeof X>` at rule runtime. */
export type TypeAliasNode = {
  id?: NameNode;
  parent?: Parent;
  typeAnnotation?: TypeAnnotation;
};

/** The grandparent node: only its kind is needed. */
type GrandparentNode = { type?: string };

/** Any node carrying just a name: `id`, `exprName`, and both halves of a qualified name. */
type NameNode = { name?: string };

/** Shape of `parent` in {@link TypeAliasNode}. */
type Parent = { parent?: GrandparentNode; type?: string };

/** Shape of `typeAnnotation` in {@link TypeAliasNode}. */
type TypeAnnotation = {
  type?: string;
  typeArguments?: TypeArguments;
  typeName?: TypeName;
};

/** One entry of `typeArguments.params`. */
type TypeArgument = { exprName?: NameNode; type?: string };

/** Shape of `typeArguments` in {@link TypeAnnotation}. */
type TypeArguments = { params?: TypeArgument[] };

/** Shape of `typeName` in {@link TypeAnnotation}. */
type TypeName = { left?: NameNode; right?: NameNode; type?: string };
