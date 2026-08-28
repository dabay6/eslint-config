import type { TypeNameNode } from './type-name-node.type.ts';

/** Minimal shape of a `TSTypeReference` node at rule runtime. */
export type TypeReferenceNode = { typeName?: TypeNameNode };
