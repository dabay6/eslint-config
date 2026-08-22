import type { TypeParamNode } from './type-param-node.type.ts';

/** Minimal shape of any node that may declare type parameters at rule runtime. */
export type TypeParamsHolder = { typeParameters?: TypeParamList };

/** The `typeParameters` payload: the declared parameter list. */
type TypeParamList = { params?: TypeParamNode[] };
