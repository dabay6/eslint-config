import type { Rule } from 'eslint';

import type { ExtractionPlan } from './types/extraction-plan.type.ts';
import type { PendingReport } from './types/pending-report.type.ts';
import type { RangedNode } from './types/ranged-node.type.ts';
import type { TsAstNode } from './types/ts-ast-node.type.ts';

import { isDeclarationFile } from './declaration-file.ts';
import {
  collectTakenNames,
  collectTypeParams,
  containsUnhoistable,
  findInsertionAnchor,
  findOwnerName,
  findPropertyKey,
  findReusableAlias,
  isArrayMember,
  isFixableFile,
  normalizeShape,
  referencesTypeParam,
  resolveName,
  singularize,
  toPascalCase,
} from './helpers/extract-nested-type.ts';

/**
 * Type-member signature node types. An inline object shape in one of these is a
 * *nested* shape inside a type/interface body — reported under `nested`, whose
 * remedy is a sibling named type rather than a whole new file.
 */
const TYPE_MEMBER_PARENTS = new Set([
  'TSCallSignatureDeclaration',
  'TSConstructSignatureDeclaration',
  'TSIndexSignature',
  'TSMethodSignature',
  'TSPropertySignature',
]);

/**
 * Type-level function node types whose TSTypeAnnotation child is a return-type
 * annotation (e.g. `type F = () => { a: number }`). The shape is still anonymous
 * and still easy to duplicate, so it is reported under `nested`.
 */
const FUNCTION_TYPE_NODES = new Set(['TSConstructorType', 'TSFunctionType']);

/**
 * Comments that govern the line *after* them rather than the statement they
 * trail. The generated helper must not be inserted between one of these and its
 * target.
 */
const NEXT_LINE_DIRECTIVES = /@ts-expect-error|@ts-ignore|@ts-nocheck|eslint-disable-next-line|prettier-ignore/u;

/** Function-like *value* node types whose TSTypeAnnotation child is a return-type annotation. */
const FUNCTION_NODES = new Set(['ArrowFunctionExpression', 'FunctionDeclaration', 'FunctionExpression']);

/**
 * Disallow anonymous inline object type literals (`{ ... }`).
 *
 * Two distinct problems share this rule:
 * - `inline` — a literal in a *value* position (type assertion, generic type
 *   argument, variable/parameter/return annotation). Remedy: a named type in its
 *   own `.type.ts` file, imported with `import type`.
 * - `nested` — a literal nested inside a type/interface body (property, index,
 *   method, call/construct signature, mapped-type value, function-type return).
 *   Remedy: a named type, which may be a non-exported sibling in the same file.
 *
 * Only the outermost literal of a nest is reported: `{ a: { b: number } }` in a
 * parameter annotation is one problem, not two.
 *
 * Exempt: declaration files — `.d.ts`, `.d.mts`, `.d.cts` (ambient/vendor
 * declarations legitimately carry inline shapes).
 * Not reported: a literal that *is* an alias body (`type Rows = { id: string }[]`,
 * `type Msg = { kind: 'a' } | { kind: 'b' }`) — there is nothing to extract.
 */
const rule: Rule.RuleModule = {
  create(context) {
    // Declaration files are ambient — inline shapes are legitimate there.
    if (isDeclarationFile(context.filename)) {
      return {};
    }

    // Transparent type combinators to look through: a literal wrapped in any of
    // these is still "in" whatever context wraps them, so `x as { … }[]` and
    // `x as { … } | undefined` must be caught, not just a literal whose
    // immediate parent is the assertion/generic node.
    const WRAPPER_TYPES = new Set([
      'TSArrayType',
      'TSConditionalType',
      'TSIndexedAccessType',
      'TSIntersectionType',
      'TSNamedTupleMember',
      'TSOptionalType',
      'TSParenthesizedType',
      'TSRestType',
      'TSTupleType',
      'TSTypeOperator',
      'TSUnionType',
    ]);

    /**
     * Additionally transparent when deciding whether a *generic argument* sits
     * in a value position or inside a type member: `Array<{ … }>` is one node
     * deeper than the plain wrappers reach.
     */
    const GENERIC_WRAPPER_TYPES = new Set([
      ...WRAPPER_TYPES,
      'TSImportType',
      'TSTypeParameterInstantiation',
      'TSTypeReference',
    ]);

    // Literals already reported this pass, so a nested literal inside one of
    // them is not reported a second time for the same underlying problem.
    const reported = new Set<TsAstNode>();

    /** True when a hoisted helper may legally be declared in this file. */
    const fixable = isFixableFile(context.filename);

    /** Reports held back until `Program:exit`, in source order. */
    const pending: PendingReport[] = [];

    /** Hoist plans for the fixable subset of `pending`, in source order. */
    const plans: ExtractionPlan[] = [];

    /**
     * Everything needed to hoist `node`, or null when the extraction would be a
     * guess or would not compile. Only property-signature shapes are named
     * confidently enough. No name is chosen here: allocation waits until every
     * plan for the file is known, so siblings cannot claim the same name.
     */
    const planExtraction = (node: TsAstNode, rawNode: Rule.Node): ExtractionPlan | null => {
      if (!fixable) {
        return null;
      }

      const key = findPropertyKey(node);
      const typeParams = collectTypeParams(node);

      if (key === null || containsUnhoistable(node) || referencesTypeParam(node, typeParams)) {
        return null;
      }

      // The key is interpolated verbatim into the generated JSDoc, so a key
      // containing a comment terminator or a line break would emit source that
      // does not parse.
      if (/\*\/|[\r\n\u2028\u2029]/u.test(key)) {
        return null;
      }

      const anchor = findInsertionAnchor(node);

      if (anchor === null) {
        return null;
      }

      const pascal = toPascalCase(key);
      const base = isArrayMember(node) ? singularize(pascal) : pascal;

      // A generated `…Type` name would trip dabay6/no-type-suffix-in-name. A
      // string-literal key that starts with a digit (`'123-items'`) survives
      // PascalCasing as a leading digit (`123Items`), which is not a valid
      // identifier — `type 123Items = ...` does not parse.
      if (base.length === 0 || base.endsWith('Type') || !/^[A-Za-z_$]/u.test(base)) {
        return null;
      }

      return {
        anchor,
        base,
        key,
        owner: findOwnerName(node),
        rawNode,
        shape: normalizeShape(context.sourceCode, rawNode),
        typeParams,
      };
    };

    /**
     * Where a generated helper should be inserted: after the anchor, and after
     * any comment trailing it on the same line. A statement's range stops at
     * its semicolon, so inserting at that point would slide a trailing
     * `// @ts-expect-error` (or a documenting comment) down onto the generated
     * helper, silently re-targeting it.
     */
    const insertionRangeFor = (anchor: TsAstNode): [number, number] => {
      const range = (anchor as unknown as RangedNode).range;
      const { sourceCode } = context;
      const endLine = sourceCode.getLocFromIndex(range[1]).line;
      let end = range[1];

      for (const comment of sourceCode.getCommentsAfter(anchor as unknown as Rule.Node)) {
        if (comment.loc?.start.line !== endLine || comment.range === undefined) {
          break;
        }

        // A next-line directive is not a trailing comment: it targets whatever
        // follows it. Inserting past one strands the directive above the
        // generated helper and silently stops suppressing the statement it was
        // written for, so leave it adjacent to that statement.
        if (NEXT_LINE_DIRECTIVES.test(comment.value)) {
          break;
        }

        end = comment.range[1];
      }

      return [range[0], end];
    };

    /**
     * True when `node` is a parameter of a *type-level* signature — a method,
     * call or construct signature, or a function/constructor type. Those
     * parameters are `Identifier`/pattern nodes exactly like value parameters,
     * so they can only be told apart by looking at what owns the parameter.
     */
    const isTypeSignatureParameter = (node: TsAstNode): boolean => {
      const owner = node.parent;

      if (owner === null) {
        return false;
      }

      return TYPE_MEMBER_PARENTS.has(owner.type) || FUNCTION_TYPE_NODES.has(owner.type);
    };

    /** True when an enclosing literal was already reported this pass. */
    const hasReportedAncestor = (node: TsAstNode): boolean => {
      let ancestor = node.parent;

      while (ancestor !== null) {
        if (reported.has(ancestor)) {
          return true;
        }

        ancestor = ancestor.parent;
      }

      return false;
    };

    return {
      /**
       * All reports are emitted here rather than during the walk. Every nested
       * shape under one declaration shares a single aggregated fix, because a
       * per-literal fix spans from the literal to the shared insertion point —
       * so siblings overlap and ESLint applies only one of them per pass. With
       * its ten-pass default that silently left work undone on a type with more
       * than ten nested shapes. Allocating names here also means the program is
       * scanned once for taken names rather than once per literal.
       */
      'Program:exit'(programRawNode) {
        const program = programRawNode as unknown as TsAstNode;
        const { sourceCode } = context;
        const taken = plans.length > 0 ? collectTakenNames(program) : new Set<string>();
        const namesByShape = new Map<string, string>();
        const fixes = new Map<Rule.Node, Rule.ReportDescriptor['fix']>();
        const groups = new Map<TsAstNode, ExtractionPlan[]>();

        for (const plan of plans) {
          const members = groups.get(plan.anchor) ?? [];

          members.push(plan);
          groups.set(plan.anchor, members);
        }

        for (const [anchor, members] of groups) {
          const replacements: [Rule.Node, string][] = [];
          let declarations = '';

          for (const member of members) {
            // An alias generated earlier in this same fix is safe to reuse: the
            // whole group lands atomically, so the reference cannot dangle.
            // But it is only safe when this declaration's own type parameters
            // do not shadow it — otherwise the reused identifier would resolve
            // to the local parameter, not the generated alias.
            const cached = namesByShape.get(member.shape) ?? null;
            let name = cached !== null && member.typeParams.has(cached) ? null : cached;

            if (name === null) {
              const existing = findReusableAlias(program, sourceCode, member.shape);

              // A same-named in-scope type parameter shadows the alias at the
              // use site, so reusing it would resolve to the wrong type.
              if (existing !== null && !member.typeParams.has(existing)) {
                name = existing;
              }
            }

            if (name === null) {
              const candidates = new Set(taken);

              for (const typeParam of member.typeParams) {
                candidates.add(typeParam);
              }

              name = resolveName(member.base, candidates);
              taken.add(name);

              // Only cache this name for shape reuse when no name was cached
              // yet. When `cached` was shadowed here, it remains correct for
              // other, unshadowed members sharing this shape — overwriting it
              // with this shadow-avoiding substitute would wrongly propagate
              // to them. The tradeoff is a second, differently-named helper
              // for the same shape rather than output that fails to compile.
              if (cached === null) {
                namesByShape.set(member.shape, name);
              }

              const doc =
                member.owner === null
                  ? `/** Shape of \`${member.key}\`. */`
                  : `/** Shape of \`${member.key}\` in {@link ${member.owner}}. */`;

              declarations += `\n\n${doc}\ntype ${name} = ${sourceCode.getText(member.rawNode)};`;
            }

            replacements.push([member.rawNode, name]);
          }

          const anchorRange = insertionRangeFor(anchor);
          const appended = declarations;

          fixes.set(members[0].rawNode, (fixer) => {
            const edits = replacements.map(([target, name]) => {
              return fixer.replaceText(target, name);
            });

            if (appended.length > 0) {
              edits.push(fixer.insertTextAfterRange(anchorRange, appended));
            }

            return edits;
          });
        }

        for (const report of pending) {
          const descriptor: Rule.ReportDescriptor = {
            data: report.position === null ? {} : { position: report.position },
            messageId: report.messageId,
            node: report.rawNode,
          };
          const fix = fixes.get(report.rawNode);

          if (fix !== undefined) {
            descriptor.fix = fix;
          }

          context.report(descriptor);
        }
      },

      // eslint's Rule.Node union only covers estree nodes; TS-AST nodes arrive at runtime
      // with additional fields (members, parent, typeAnnotation, etc.).
      TSTypeLiteral(rawNode: Rule.Node) {
        const node = rawNode as unknown as TsAstNode;

        // Empty object types ({}) carry no custom shape — ignore them.
        if ((node.members?.length ?? 0) === 0) {
          return;
        }

        // An enclosing literal was already reported; extracting it resolves this one too.
        if (hasReportedAncestor(node)) {
          return;
        }

        /** Record the literal as reported, and plan its hoist when one applies. */
        const report = (messageId: string, position?: string) => {
          reported.add(node);
          pending.push({ messageId, node, position: position ?? null, rawNode });

          // Only `nested` is fixable: the `inline` remedy is a whole new file,
          // which an ESLint fixer cannot create.
          if (messageId !== 'nested') {
            return;
          }

          const plan = planExtraction(node, rawNode);

          if (plan !== null) {
            plans.push(plan);
          }
        };

        // Walk up through wrapper combinators to the effective context node.
        // A union/array/intersection in *declaration* position (e.g. a
        // `type X = { a } | { b }` alias body) lands on a TSTypeAliasDeclaration
        // and is correctly left unflagged.
        let current: TsAstNode = node;
        let parent = current.parent;

        while (parent !== null && WRAPPER_TYPES.has(parent.type)) {
          current = parent;
          parent = current.parent;
        }

        if (parent === null) {
          return;
        }

        if (
          (parent.type === 'TSAsExpression' || parent.type === 'TSTypeAssertion') &&
          parent.typeAnnotation === current
        ) {
          report('inline', 'a type assertion');

          return;
        }

        if (parent.type === 'TSTypeParameterInstantiation') {
          // A generic argument is only a *value* position when the generic
          // itself is in one. `author: Array<{ login: string }>` inside a type
          // body is a nested member shape — extractable to a sibling type — not
          // a cast that needs a whole new file.
          let outer: TsAstNode = parent;
          let outerParent = outer.parent;

          while (outerParent !== null && GENERIC_WRAPPER_TYPES.has(outerParent.type)) {
            outer = outerParent;
            outerParent = outer.parent;
          }

          // A mapped type holds its value directly, with no TSTypeAnnotation in
          // between, so the climb lands on the TSMappedType itself.
          if (outerParent?.type === 'TSMappedType') {
            report('nested');

            return;
          }

          const memberOwner = outerParent?.type === 'TSTypeAnnotation' ? outerParent.parent : null;

          // `x is Array<{ valid: true }>` puts a TSTypePredicate between the
          // generic argument and the signature that owns it, so neither test
          // above matches and the shape was previously misclassified as `inline`.
          if (memberOwner?.type === 'TSTypePredicate') {
            const predicateOwner = memberOwner.parent?.parent ?? null;

            if (
              predicateOwner !== null &&
              (TYPE_MEMBER_PARENTS.has(predicateOwner.type) || FUNCTION_TYPE_NODES.has(predicateOwner.type))
            ) {
              report('nested');
            } else {
              report('inline', 'a generic type argument');
            }

            return;
          }

          if (
            memberOwner !== null &&
            (TYPE_MEMBER_PARENTS.has(memberOwner.type) ||
              FUNCTION_TYPE_NODES.has(memberOwner.type) ||
              isTypeSignatureParameter(memberOwner))
          ) {
            report('nested');

            return;
          }

          report('inline', 'a generic type argument');

          return;
        }

        // Mapped-type values attach directly to TSMappedType — unlike every other
        // member position, there is no intervening TSTypeAnnotation node.
        if (parent.type === 'TSMappedType') {
          report('nested');

          return;
        }

        if (parent.type === 'TSTypeAnnotation') {
          const annotationParent = parent.parent;

          if (annotationParent === null) {
            return;
          }

          // Type-level positions: a member signature body, or a function-type
          // return. Remedy is a sibling named type, not a new file.
          if (TYPE_MEMBER_PARENTS.has(annotationParent.type) || FUNCTION_TYPE_NODES.has(annotationParent.type)) {
            report('nested');

            return;
          }

          // `x is { valid: true }` puts a TSTypePredicate between the literal
          // and the signature that owns it, so neither test above matches and
          // the shape was previously missed entirely.
          if (annotationParent.type === 'TSTypePredicate') {
            const predicateOwner = annotationParent.parent?.parent ?? null;

            if (
              predicateOwner !== null &&
              (TYPE_MEMBER_PARENTS.has(predicateOwner.type) || FUNCTION_TYPE_NODES.has(predicateOwner.type))
            ) {
              report('nested');
            } else {
              report('inline', 'a type annotation');
            }

            return;
          }

          // A *type-level* signature's parameter also hangs off an Identifier,
          // so the value-position test below cannot tell the two apart on the
          // annotation's immediate parent alone. `type T = { m(o: { a: 1 }): void }`
          // is a nested member shape, not a cast needing its own file.
          if (isTypeSignatureParameter(annotationParent)) {
            report('nested');

            return;
          }

          // Value positions:
          // - parent of the annotation is an Identifier (variable / parameter),
          // - parent of the annotation is a destructuring pattern (destructured
          //   variable / parameter, e.g. `({ x }: { x: string }) => {}`),
          // - parent of the annotation is a function node (return type).
          if (
            annotationParent.type === 'Identifier' ||
            annotationParent.type === 'PropertyDefinition' ||
            annotationParent.type === 'ObjectPattern' ||
            annotationParent.type === 'ArrayPattern' ||
            annotationParent.type === 'RestElement' ||
            FUNCTION_NODES.has(annotationParent.type)
          ) {
            report('inline', 'a type annotation');
          }
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        'Disallow inline object type literals in type assertions, generic type arguments, ' +
        'type annotations, and nested type-member positions',
    },
    fixable: 'code',
    messages: {
      inline:
        'Inline object type literal in {{position}}. ' +
        'Define a named type in its own .type.ts file and import it with `import type`.',
      nested:
        'Nested inline object type literal. ' +
        'Extract it to a named type — non-exported in this file, or its own .type.ts file.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
