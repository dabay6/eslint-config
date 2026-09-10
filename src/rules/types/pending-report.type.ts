import type { Rule } from 'eslint';

import type { TsAstNode } from './ts-ast-node.type.ts';

/**
 * A report held back until `Program:exit`. Deferring lets every nested shape
 * under one declaration share a single aggregated fix, which is what keeps
 * `eslint --fix` from stalling on ESLint's ten-pass ceiling.
 */
export type PendingReport = {
  messageId: string;
  node: TsAstNode;
  position: null | string;
  rawNode: Rule.Node;
};
