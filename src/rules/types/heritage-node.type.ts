import type { HeritageExpression } from './heritage-expression.type.ts';

/** Minimal shape of a heritage clause (`extends` / `implements`) at rule runtime. */
export type HeritageNode = { expression?: HeritageExpression };
