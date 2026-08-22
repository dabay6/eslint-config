import type { Rule } from 'eslint';

import type { TsAstNode } from './ts-ast-node.type.ts';

/**
 * Everything needed to hoist one nested shape, resolved while walking the tree
 * but before any name is allocated. Naming happens later, once all plans for a
 * file are known, so sibling shapes cannot claim the same name.
 */
export type ExtractionPlan = {
  anchor: TsAstNode;
  base: string;
  key: string;
  owner: null | string;
  rawNode: Rule.Node;
  shape: string;
  typeParams: Set<string>;
};
