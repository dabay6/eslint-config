import type { Rule } from 'eslint';

import type { LinePosition } from './line-position.type.ts';

/** Minimal shape of a union or intersection type node at rule runtime. */
export type TypeOperandList = { types: TypeOperand[] };

/** The subset of a member's source location this rule reads. */
type MemberLocation = { end: LinePosition };

/** A single member of a {@link TypeOperandList}, carrying the line the rule compares. */
type TypeOperand = Rule.Node & { loc: MemberLocation };
