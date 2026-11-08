import type { Rule } from 'eslint';

import type { LocatedComment } from './types/located-comment.type.ts';
import type { TypeOperandList } from './types/type-operand-list.type.ts';

/**
 * Tooling directives (`// eslint-disable-next-line`, `// @ts-expect-error`, …)
 * are not documentation, so they are exempt. A directive must sit adjacent to
 * the line it targets, which makes "move it to the end of the line" — the advice
 * this rule gives — wrong for them.
 */
const DIRECTIVE = /^\s*(?:eslint|globals?|exported|@ts-|prettier-|biome-|istanbul|c8|v8)\b/;

/**
 * Forbid leading comments on the members of an inline union or intersection type.
 *
 * `perfectionist/sort-union-types` and `perfectionist/sort-intersection-types`
 * reorder members without carrying their leading comments, so after `--fix` each
 * doc block describes a different member than the author wrote it for. Nothing
 * fails and the diff reads as a pure reorder, which is what makes the rot
 * invisible in review. Reproduced against eslint-plugin-perfectionist 5.11.0; see
 * docs/research/2026-08-31-perfectionist-union-comment-orphaning.md.
 *
 * Already being in sorted order is NOT a safe state, so this rule deliberately
 * does not check it: sorting keys WITHIN a member can move a non-discriminant key
 * to the front and change which member sorts first, so a union that looks
 * correctly ordered today silently reorders when a member or a key is added.
 *
 * Both remedies the message names are safe. A named type's own JSDoc travels with
 * its declaration, and a TRAILING comment on a member is carried correctly by the
 * perfectionist sort rules.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const { sourceCode } = context;

    const checkOperands = (rawNode: Rule.Node) => {
      const { types } = rawNode as unknown as TypeOperandList;

      for (const [index, member] of types.entries()) {
        // A member's leading comment can sit on either side of its `|` / `&`
        // operator, and the sort fixer orphans both positions. The group before
        // the operator is what catches the FIRST member's comment: that comment
        // falls outside the union node's own range (it sits between the `=` and
        // the union), so bounding the search by the union node would miss it —
        // but the token before the first operator is the `=`.
        const operator = sourceCode.getTokenBefore(member);
        const isOperator =
          operator !== null && operator.type === 'Punctuator' && (operator.value === '|' || operator.value === '&');
        const candidates = [
          ...(isOperator ? (sourceCode.getCommentsBefore(operator) as LocatedComment[]) : []),
          ...(sourceCode.getCommentsBefore(member) as LocatedComment[]),
        ];

        // A comment between two members is ambiguous: it can be the previous
        // member's trailing comment or this member's leading one. The line
        // decides — one that STARTS on the line the previous member ends on
        // trails that member, and trailing comments are carried correctly by the
        // sort fixer, so they are the sanctioned escape hatch and never reported.
        const previousEndLine = index > 0 ? types[index - 1].loc.end.line : null;
        const isLeading = (comment: LocatedComment) => {
          return previousEndLine === null || comment.loc.start.line !== previousEndLine;
        };

        if (
          candidates.some((comment) => {
            return isLeading(comment) && !DIRECTIVE.test(comment.value);
          })
        ) {
          context.report({ messageId: 'noUnionMemberComment', node: member });
        }
      }
    };

    return {
      TSIntersectionType: checkOperands,
      TSUnionType: checkOperands,
    };
  },
  meta: {
    docs: {
      description:
        'No leading comment on an inline union or intersection member; use a named type or a trailing comment',
    },
    messages: {
      noUnionMemberComment:
        'A leading comment on a union/intersection member is reordered away from it by perfectionist ' +
        'sorting, leaving the comment describing a different member. Extract the member into a named ' +
        'type, or move the comment to the end of the member line.',
    },
    schema: [],
    type: 'suggestion',
  },
};

export default rule;
