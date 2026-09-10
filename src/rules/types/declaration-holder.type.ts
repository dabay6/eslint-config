import type { TsAstNode } from './ts-ast-node.type.ts';

/** Minimal shape of an `ExportNamedDeclaration`'s inner declaration at rule runtime. */
export type DeclarationHolder = { declaration?: TsAstNode };
