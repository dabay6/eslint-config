import type { TsAstNode } from './ts-ast-node.type.ts';

/** Minimal shape of a `Program` node's statement list at rule runtime. */
export type ProgramNode = { body?: TsAstNode[] };
