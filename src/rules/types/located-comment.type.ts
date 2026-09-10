import type { LinePosition } from './line-position.type.ts';

/**
 * A comment token with the line span needed to tell a member's leading comment
 * from the previous member's trailing one.
 */
export type LocatedComment = { loc: CommentLocation; value: string };

/** The subset of a comment's source location this rule reads. */
type CommentLocation = { start: LinePosition };
