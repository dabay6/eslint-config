import type { Rule, SourceCode } from 'eslint';

import type { AccessibilityNode } from './types/accessibility-node.type.ts';
import type { CommentToken } from './types/comment-token.type.ts';
import type { InitNode } from './types/init-node.type.ts';
import type { MethodNode } from './types/method-node.type.ts';
import type { NamedDecl } from './types/named-decl.type.ts';
import type { ParentNode } from './types/parent-node.type.ts';

/** Returns true if `node`'s first ancestor of a function-body kind is absent. */
const isModuleTopLevel = (node: Rule.Node): boolean => {
  let current: ParentNode | null | undefined = (node as unknown as ParentNode).parent;

  while (current != null) {
    const nodeType = current.type;

    if (
      nodeType === 'FunctionDeclaration' ||
      nodeType === 'FunctionExpression' ||
      nodeType === 'ArrowFunctionExpression'
    ) {
      return false;
    }

    // ClassBody is intentionally transparent: a MethodDefinition inside a class
    // is still considered top-level for the purposes of this check.
    current = current.parent;
  }

  return true;
};

/**
 * Returns true when a `VariableDeclarator` belongs to a top-level `const`/`let`
 * statement — its parent `VariableDeclaration` sits directly under `Program` or
 * an `ExportNamedDeclaration`. This excludes for-loop heads (`for (const x of xs)`)
 * and other non-statement declarator positions, which `isModuleTopLevel` alone
 * would misclassify as documentable.
 *
 * @param node - The `VariableDeclarator` rule node to test.
 * @returns True if the declarator is part of a top-level variable statement.
 */
const isTopLevelVarStatement = (node: Rule.Node): boolean => {
  const declaration = (node as unknown as ParentNode).parent;

  if (declaration?.type !== 'VariableDeclaration') {
    return false;
  }

  const grandparentType = declaration.parent?.type;

  return grandparentType === 'Program' || grandparentType === 'ExportNamedDeclaration';
};

/**
 * Returns true when the node is a documentable function-like construct.
 *
 * Covered:
 * - `FunctionDeclaration` at module top level (not inside another function).
 * - Class `MethodDefinition` of kind `method`
 *   (constructors and get/set accessors are exempt).
 * - `VariableDeclarator` whose init is an `ArrowFunctionExpression` or
 *   `FunctionExpression`, at module top level (not nested, not an inline
 *   call argument).
 * - Class `PropertyDefinition` whose value is an `ArrowFunctionExpression`
 *   or `FunctionExpression` (class-field arrow).
 *
 * Excluded:
 * - `constructor` MethodDefinitions (covered by the class's own doc).
 * - `get`/`set` MethodDefinitions (accessor exemption).
 * - `ObjectExpression` shorthand methods (`Property` with `method: true`).
 * - Arrow/function expressions used as inline call arguments.
 * - TSMethodSignature / TSFunctionType (interface/type shapes, not impls).
 * - Overload-signature `TSDeclareFunction` nodes — only the implementation
 *   signature is documentable.
 *
 * @param node - The ESLint rule node to test.
 * @returns True if the node is a documentable function-like construct.
 */
export const isDocumentableFunction = (node: Rule.Node): boolean => {
  const nodeType = node.type;

  if (nodeType === 'FunctionDeclaration') {
    // Overload signatures (TSDeclareFunction) are a separate node type;
    // plain FunctionDeclaration is always the implementation.
    return isModuleTopLevel(node);
  }

  if (nodeType === 'MethodDefinition') {
    const methodNode = node as unknown as MethodNode;

    // Constructors are exempt: a documented class covers its constructor, and
    // requiring a separate constructor doc yields only redundant "constructs
    // the thing" summaries. Only `method`-kind definitions are documentable
    // (get/set accessors are handled below by returning false).
    return methodNode.kind === 'method';
  }

  if (nodeType === 'VariableDeclarator') {
    const declaratorNode = node as unknown as InitNode;
    const initType = declaratorNode.init?.type;
    const isArrowOrFn = initType === 'ArrowFunctionExpression' || initType === 'FunctionExpression';

    if (!isArrowOrFn) {
      return false;
    }

    return isModuleTopLevel(node);
  }

  if (nodeType === 'PropertyDefinition') {
    const fieldNode = node as unknown as InitNode;
    const valueType = fieldNode.value?.type;

    return valueType === 'ArrowFunctionExpression' || valueType === 'FunctionExpression';
  }

  return false;
};

/**
 * Returns true when the node is a documentable non-function declaration:
 * a top-level `TSTypeAliasDeclaration`, a top-level `TSInterfaceDeclaration`,
 * or a top-level `VariableDeclarator` whose init is NOT a function/arrow
 * (function inits are covered by {@link isDocumentableFunction}).
 *
 * @param node - The ESLint rule node to test.
 * @returns True if the node is a documentable non-function declaration.
 */
export const isDocumentableDeclaration = (node: Rule.Node): boolean => {
  const nodeType = node.type as string;

  if (nodeType === 'TSTypeAliasDeclaration' || nodeType === 'TSInterfaceDeclaration') {
    return isModuleTopLevel(node);
  }

  if (nodeType === 'VariableDeclarator') {
    const initType = (node as unknown as InitNode).init?.type;
    const isArrowOrFn = initType === 'ArrowFunctionExpression' || initType === 'FunctionExpression';

    if (isArrowOrFn) {
      return false;
    }

    // Only genuine top-level `const`/`let` statements are documentable — not
    // for-loop heads (`for (const x of xs)`), which are at module scope but
    // must not require JSDoc.
    return isTopLevelVarStatement(node);
  }

  return false;
};

/**
 * Returns true when the node is a `VariableDeclarator` whose name carries the
 * dabay6 `Schema` suffix (a Zod schema const).
 *
 * @param node - The ESLint rule node to test.
 * @returns True if the node is a `…Schema`-named variable declarator.
 */
export const isSchemaConst = (node: Rule.Node): boolean => {
  if (node.type !== 'VariableDeclarator') {
    return false;
  }

  const name = (node as unknown as NamedDecl).id?.name;

  return typeof name === 'string' && name.endsWith('Schema');
};

/** Walks up to find if a VariableDeclarator's enclosing declaration is exported. */
const isVarDeclaratorExported = (node: Rule.Node): boolean => {
  const parent = (node as unknown as ParentNode).parent; // VariableDeclaration

  if (parent?.type !== 'VariableDeclaration') {
    return false;
  }

  const grandparent = parent.parent;

  // `export default const …` is a syntax error, so ExportDefaultDeclaration is unreachable here.
  return grandparent?.type === 'ExportNamedDeclaration';
};

/**
 * Returns true when the documentable node is "public" — either exported from
 * the module, or a class method whose accessibility is not `private`/`protected`.
 *
 * A `FunctionDeclaration` is exported when its parent is `ExportNamedDeclaration`
 * or `ExportDefaultDeclaration`. A `VariableDeclarator` is exported when its
 * enclosing `VariableDeclaration`'s parent is an export declaration. A
 * `MethodDefinition` or `PropertyDefinition` is public when its `accessibility`
 * is absent (TypeScript default = public) or explicitly `'public'`.
 *
 * @param node - A node that has already passed `isDocumentableFunction`.
 * @returns True if the node is publicly visible.
 */
export const isPublic = (node: Rule.Node): boolean => {
  const nodeType = node.type as string;

  if (nodeType === 'FunctionDeclaration') {
    const parent = (node as unknown as ParentNode).parent;

    return parent?.type === 'ExportNamedDeclaration' || parent?.type === 'ExportDefaultDeclaration';
  }

  if (nodeType === 'VariableDeclarator') {
    return isVarDeclaratorExported(node);
  }

  if (nodeType === 'MethodDefinition' || nodeType === 'PropertyDefinition') {
    const acc = (node as unknown as AccessibilityNode).accessibility;

    return acc !== 'private' && acc !== 'protected';
  }

  if (nodeType === 'TSTypeAliasDeclaration' || nodeType === 'TSInterfaceDeclaration') {
    const parent = (node as unknown as ParentNode).parent;

    return parent?.type === 'ExportNamedDeclaration';
  }

  return false;
};

/**
 * Resolves the outermost node that a leading JSDoc comment would attach to.
 *
 * A JSDoc sits before the `export` keyword (or before `const`/`function`),
 * not before the inner function node, so we must walk up to the correct
 * anchor before calling `getCommentsBefore`.
 *
 * Rules:
 * - FunctionDeclaration / FunctionExpression / ArrowFunctionExpression whose
 *   parent is ExportNamedDeclaration or ExportDefaultDeclaration → anchor = parent.
 * - VariableDeclarator → anchor = VariableDeclaration (declarator's parent);
 *   if that VariableDeclaration is wrapped in ExportNamedDeclaration → anchor = export.
 * - MethodDefinition → anchor = the MethodDefinition itself.
 * - Anything else → anchor = the node itself.
 */
const resolveJsDocAnchor = (node: Rule.Node): Rule.Node => {
  const parent = (node as unknown as ParentNode).parent;

  if (parent?.type === 'ExportNamedDeclaration' || parent?.type === 'ExportDefaultDeclaration') {
    return parent as unknown as Rule.Node;
  }

  if (node.type === 'VariableDeclarator') {
    // parent is VariableDeclaration
    const varDecl = parent as unknown as ParentNode;
    const grandparent = varDecl.parent;

    if (grandparent?.type === 'ExportNamedDeclaration') {
      return grandparent as unknown as Rule.Node;
    }

    return parent as unknown as Rule.Node;
  }

  return node;
};

/**
 * Returns true when a JSDoc block comment (`/** … *\/`) appears in `node`'s
 * leading-comment group.
 *
 * Uses `sourceCode.getCommentsBefore(anchor)` — which returns only the
 * comments between the previous token and the anchor node — and checks whether
 * ANY of them is a JSDoc block. Scanning the whole group (rather than only the
 * last comment) means an intervening directive such as
 * `// eslint-disable-next-line`, which must sit adjacent to its target and thus
 * pushes the JSDoc up a line, does not hide the block. Because the group is
 * bounded by the previous token, a block found here still cannot belong to an
 * earlier, unrelated function.
 *
 * The anchor is resolved to the outermost node the JSDoc attaches to (e.g.
 * the `export` keyword node), because JSDoc comments precede `export` or
 * `const`, not the inner function expression.
 *
 * @param node - The rule node to inspect.
 * @param sourceCode - The ESLint source-code object for the file being linted.
 * @returns True if a JSDoc block comment precedes the node.
 */
export const hasJsDoc = (node: Rule.Node, sourceCode: SourceCode): boolean => {
  const anchor = resolveJsDocAnchor(node);
  const comments = sourceCode.getCommentsBefore(anchor) as CommentToken[];

  // Recognize a JSDoc block ANYWHERE in the anchor's leading-comment group, not
  // only as the immediately-preceding comment. An `// eslint-disable-next-line`
  // directive must sit adjacent to the declaration it targets, which forces any
  // JSDoc above it to be non-adjacent; checking only the last comment would miss
  // it. `getCommentsBefore` returns only the comments between the previous token
  // and the anchor, so a block found here belongs to THIS declaration — it can't
  // grab an earlier, unrelated function's JSDoc.
  return comments.some((comment) => {
    return comment.type === 'Block' && comment.value.startsWith('*');
  });
};
