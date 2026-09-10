/** The `typeName` payload of a `TSTypeReference`: an identifier or qualified name (`Foo.Bar`, recursively). */
export type TypeNameNode = { left?: TypeNameNode; name?: string; type?: string };
