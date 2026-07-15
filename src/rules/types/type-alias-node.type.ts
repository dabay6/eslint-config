/** Minimal shape of a `TSTypeAliasDeclaration` whose value may be `z.infer<typeof X>` at rule runtime. */
export type TypeAliasNode = {
  id?: { name?: string };
  parent?: { parent?: { type?: string }; type?: string };
  typeAnnotation?: {
    type?: string;
    typeArguments?: { params?: { exprName?: { name?: string }; type?: string }[] };
    typeName?: { left?: { name?: string }; right?: { name?: string }; type?: string };
  };
};
