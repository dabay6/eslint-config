import type { VarDeclarator } from '@/rules/types/var-declarator.type.ts';

/** Minimal shape of an exported `const` declaration at rule runtime. */
export type ExportDecl = {
  declaration?: { declarations?: VarDeclarator[]; type?: string };
  parent?: { type?: string };
};
