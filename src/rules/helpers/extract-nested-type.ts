import type { Rule } from 'eslint';

import type { DeclarationHolder } from '@/rules/types/declaration-holder.type.ts';
import type { HeritageExpression } from '@/rules/types/heritage-expression.type.ts';
import type { HeritageNode } from '@/rules/types/heritage-node.type.ts';
import type { ImportSpecifiersNode } from '@/rules/types/import-specifiers-node.type.ts';
import type { InferTypeNode } from '@/rules/types/infer-type-node.type.ts';
import type { KeyedNode } from '@/rules/types/keyed-node.type.ts';
import type { NamedDecl } from '@/rules/types/named-decl.type.ts';
import type { ProgramNode } from '@/rules/types/program-node.type.ts';
import type { TsAstNode } from '@/rules/types/ts-ast-node.type.ts';
import type { TypeNameNode } from '@/rules/types/type-name-node.type.ts';
import type { TypeParamsHolder } from '@/rules/types/type-params-holder.type.ts';
import type { TypeReferenceNode } from '@/rules/types/type-reference-node.type.ts';

/** Filenames where declaring a new top-level type is legal (`no-type-outside-type-file`). */
const FIXABLE_FILE_SUFFIXES = ['.type.ts', '.props.ts', '.schema.ts'];

/** Node types that make a hoisted shape meaningless or wrong. */
const UNHOISTABLE_NODES = new Set(['TSInferType', 'TSThisType']);

/** Wrapper combinators that may sit between a member signature and its literal. */
const WRAPPERS = new Set([
  'TSArrayType',
  'TSConditionalType',
  'TSImportType',
  'TSIndexedAccessType',
  'TSIntersectionType',
  'TSNamedTupleMember',
  'TSOptionalType',
  'TSParenthesizedType',
  'TSRestType',
  'TSTupleType',
  'TSTypeOperator',
  'TSTypeParameterInstantiation',
  'TSTypeReference',
  'TSUnionType',
]);

/** Generic containers whose element name should be singularized, like `Foo[]`. */
const ARRAY_LIKE_REFERENCES = new Set(['Array', 'ReadonlyArray', 'Set']);

/**
 * Heritage-clause node types. This parser emits `TSInterfaceHeritage` and
 * `TSClassImplements`; `TSExpressionWithTypeArguments` is the older shared
 * form and is matched too so the check survives a parser change.
 */
const HERITAGE_NODES = new Set(['TSClassImplements', 'TSExpressionWithTypeArguments', 'TSInterfaceHeritage']);

/** Declaration node types that can own a nested shape. */
const TYPE_DECLARATIONS = new Set(['TSInterfaceDeclaration', 'TSTypeAliasDeclaration']);

/**
 * Declarations that occupy the *type* namespace, so a generated alias sharing
 * one of their names is a duplicate identifier. Classes, enums and namespaces
 * count here even though they are values too.
 */
const TYPE_NAMESPACE_DECLARATIONS = new Set([
  'ClassDeclaration',
  'TSEnumDeclaration',
  'TSInterfaceDeclaration',
  'TSModuleDeclaration',
  'TSTypeAliasDeclaration',
]);

/**
 * Global types common enough that shadowing one is a realistic hazard. The AST
 * cannot enumerate ambient names, so this backstops the reference scan for the
 * case where nothing in the module mentions the global yet.
 *
 * This also covers TypeScript's built-in utility types (`Partial`, `Record`,
 * …): a generated alias named after one would silently change the meaning of
 * any other member that uses it. `ReturnType` is deliberately omitted — a
 * generated name ending in `Type` is already rejected before it reaches this
 * set (see the `endsWith('Type')` guard in `no-inline-object-type`'s
 * `buildFix`), so listing it here would be redundant.
 *
 * The DOM entries (`Window`, `Document`, …) matter beyond ordinary shadowing:
 * in a *script* file (no import/export anywhere in the module) TypeScript
 * treats every top-level declaration as global, so a generated `type Window`
 * is not a local shadow — it is a second, conflicting global `Window` and the
 * file fails to compile. This list is a pragmatic denylist of the DOM globals
 * most likely to be reached by PascalCasing a common property key (`window`,
 * `document`, `location`, …), not an exhaustive enumeration of `lib.dom`; an
 * ambient name outside this set can still collide.
 */
const GLOBAL_TYPE_NAMES = new Set([
  'Array',
  'Awaited',
  'Blob',
  'Boolean',
  'ConstructorParameters',
  'Date',
  'Document',
  'DOMException',
  'Element',
  'Error',
  'Event',
  'Exclude',
  'Extract',
  'File',
  'FormData',
  'Function',
  'Headers',
  'History',
  'HTMLElement',
  'InstanceType',
  'Location',
  'Map',
  'Navigator',
  'Node',
  'NonNullable',
  'Number',
  'Object',
  'Omit',
  'Parameters',
  'Partial',
  'Pick',
  'Promise',
  'Readonly',
  'ReadonlyArray',
  'Record',
  'RegExp',
  'Request',
  'Required',
  'Response',
  'Set',
  'Storage',
  'String',
  'Symbol',
  'Text',
  'URL',
  'WebSocket',
  'Window',
  'Worker',
  'XMLHttpRequest',
]);

/** Walk up to the enclosing type or interface declaration, or null when there is none. */
const findEnclosingDeclaration = (node: TsAstNode): TsAstNode | null => {
  let current: TsAstNode | null = node;

  while (current !== null && !TYPE_DECLARATIONS.has(current.type)) {
    current = current.parent;
  }

  return current;
};

/** True when `value` looks like an AST node. */
const isNode = (value: unknown): boolean => {
  return value !== null && typeof value === 'object' && typeof (value as TsAstNode).type === 'string';
};

/** Every child node of `node`, skipping the `parent` backlink that would cycle. */
const childNodes = (node: TsAstNode): TsAstNode[] => {
  const children: TsAstNode[] = [];

  for (const value of Object.values(node as unknown as Record<string, unknown>)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isNode(item)) {
          children.push(item as TsAstNode);
        }
      }
    } else if (isNode(value) && value !== node.parent) {
      children.push(value as TsAstNode);
    }
  }

  return children;
};

/** True when a new top-level type declaration is legal in this file. */
export const isFixableFile = (filename: string): boolean => {
  return FIXABLE_FILE_SUFFIXES.some((suffix) => {
    return filename.endsWith(suffix);
  });
};

/**
 * A canonical, comparable form of a type shape: the sequence of token values,
 * with a separator that cannot appear inside a token. Whitespace and comments
 * *between* tokens (trivia) are dropped by tokenization itself and never
 * affect equality, but each token's own text — including the exact contents
 * of a string or template literal — is preserved verbatim. A naive
 * whitespace-collapsing comparison would treat `{ value: 'a b' }` and
 * `{ value: 'a  b' }` as the same shape and silently change the accepted
 * literal when the fixer reuses one for the other; comparing tokens avoids
 * touching literal text at all.
 */
export const normalizeShape = (sourceCode: Rule.RuleContext['sourceCode'], node: Rule.Node): string => {
  return sourceCode
    .getTokens(node)
    .map((token) => {
      return token.value;
    })
    .join(' ');
};

/** PascalCase a property key: `raw_issue`, `raw-issue`, and `rawIssue` all become `RawIssue`. */
export const toPascalCase = (key: string): string => {
  return key
    .split(/[^a-zA-Z0-9]+/u)
    .filter(Boolean)
    .flatMap((word) => {
      return word.split(/(?=[A-Z])/u);
    })
    .filter(Boolean)
    .map((part) => {
      return `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`;
    })
    .join('');
};

/**
 * Naive English singularization, enough for property keys. Only the endings that
 * actually show up in member names are handled; anything else is left alone.
 */
export const singularize = (name: string): string => {
  if (/[^aeiou]ies$/u.test(name)) {
    return `${name.slice(0, -3)}y`;
  }

  if (/(?:ch|sh|s|x|z)es$/u.test(name)) {
    return name.slice(0, -2);
  }

  if (/[^s]s$/u.test(name)) {
    return name.slice(0, -1);
  }

  return name;
};

/**
 * The statement a hoisted helper should be inserted after: the enclosing type or
 * interface declaration, or its `export` wrapper. Null when that declaration is
 * not top-level — a type declared inside a function body has no module-scope
 * anchor, and hoisting out of it would change what the helper can see.
 */
export const findInsertionAnchor = (node: TsAstNode): TsAstNode | null => {
  const declaration = findEnclosingDeclaration(node);
  const parent = declaration?.parent ?? null;

  if (parent === null) {
    return null;
  }

  if (parent.type === 'Program') {
    return declaration;
  }

  if (parent.type === 'ExportNamedDeclaration' && parent.parent?.type === 'Program') {
    return parent;
  }

  // `export default interface Foo {}` / `export default type Foo = …` wrap the
  // declaration the same way `ExportNamedDeclaration` does; a nested shape
  // inside one is just as safely hoistable.
  if (parent.type === 'ExportDefaultDeclaration' && parent.parent?.type === 'Program') {
    return parent;
  }

  return null;
};

/** The declared name of the type or interface enclosing `node`, or null. */
export const findOwnerName = (node: TsAstNode): null | string => {
  const name = (findEnclosingDeclaration(node) as NamedDecl | null)?.id?.name;

  return typeof name === 'string' ? name : null;
};

/** `node` and every descendant, breadth-first. */
const descendants = (node: TsAstNode): TsAstNode[] => {
  const found: TsAstNode[] = [node];
  let index = 0;

  while (index < found.length) {
    found.push(...childNodes(found[index]));
    index += 1;
  }

  return found;
};

/** True when any descendant of `node` is a node type that must not be hoisted. */
export const containsUnhoistable = (node: TsAstNode): boolean => {
  return descendants(node).some((current) => {
    return UNHOISTABLE_NODES.has(current.type);
  });
};

/** Every type-parameter name in scope at `node`, from all enclosing declarations. */
export const collectTypeParams = (node: TsAstNode): Set<string> => {
  const names = new Set<string>();
  let current: TsAstNode | null = node;

  while (current !== null) {
    for (const param of (current as TypeParamsHolder).typeParameters?.params ?? []) {
      if (typeof param.name?.name === 'string') {
        names.add(param.name.name);
      }
    }

    // A conditional type's `infer U` binds `U` across its branches, so a shape
    // in the true branch may use a name introduced by an ancestor rather than
    // by anything inside the shape itself.
    if (current.type === 'TSConditionalType') {
      for (const inferred of descendants(current)) {
        const inferredName = (inferred as InferTypeNode).typeParameter?.name?.name;

        if (inferred.type === 'TSInferType' && typeof inferredName === 'string') {
          names.add(inferredName);
        }
      }
    }

    current = current.parent;
  }

  return names;
};

/** True when `node`'s subtree references any of `names` as a type. */
export const referencesTypeParam = (node: TsAstNode, names: Set<string>): boolean => {
  if (names.size === 0) {
    return false;
  }

  return descendants(node).some((current) => {
    const typeName = (current as TypeReferenceNode).typeName;

    return (
      current.type === 'TSTypeReference' &&
      typeName?.type === 'Identifier' &&
      typeof typeName.name === 'string' &&
      names.has(typeName.name)
    );
  });
};

/**
 * The property key a literal hangs off, or null when the literal sits in a
 * position whose name would be a guess (index/method/call/construct signature,
 * mapped-type value, function-type return).
 */
export const findPropertyKey = (node: TsAstNode): null | string => {
  let current: TsAstNode = node;
  let parent = current.parent;

  while (parent !== null && WRAPPERS.has(parent.type)) {
    current = parent;
    parent = current.parent;
  }

  if (parent?.type !== 'TSTypeAnnotation' || parent.parent === null) {
    return null;
  }

  const signature = parent.parent;

  if (signature.type !== 'TSPropertySignature') {
    return null;
  }

  const key = (signature as KeyedNode).key;

  if (key?.type === 'Identifier' && typeof key.name === 'string') {
    return key.name;
  }

  if (key?.type === 'Literal' && typeof key.value === 'string') {
    return key.value;
  }

  return null;
};

/** True when the literal is wrapped in an array or tuple type, so its name should be singular. */
export const isArrayMember = (node: TsAstNode): boolean => {
  let current: TsAstNode = node;
  let parent = current.parent;

  while (parent !== null && WRAPPERS.has(parent.type)) {
    if (parent.type === 'TSArrayType' || parent.type === 'TSTupleType') {
      return true;
    }

    if (parent.type === 'TSTypeReference') {
      const typeName = (parent as TypeReferenceNode).typeName;

      if (typeof typeName?.name === 'string' && ARRAY_LIKE_REFERENCES.has(typeName.name)) {
        return true;
      }
    }

    current = parent;
    parent = current.parent;
  }

  return false;
};

/** The leftmost identifier of a (possibly nested) qualified type name, e.g. `Foo` in `Foo.Bar.Baz`. */
const qualifiedNameRoot = (typeName: TypeNameNode): null | string => {
  let current: TypeNameNode | undefined = typeName;

  while (current?.type === 'TSQualifiedName') {
    current = current.left;
  }

  return typeof current?.name === 'string' ? current.name : null;
};

/**
 * The leftmost identifier of a heritage expression. `extends Namespace.Base`
 * arrives as a MemberExpression — unlike a qualified *type reference*, which
 * uses TSQualifiedName — so it needs its own walk down the `object` chain.
 */
const heritageRoot = (expression: HeritageExpression | undefined): null | string => {
  let current = expression;

  while (current?.type === 'MemberExpression') {
    current = current.object;
  }

  return typeof current?.name === 'string' ? current.name : null;
};

/** Names already bound at module scope: declared types and imported bindings. */
export const collectTakenNames = (program: TsAstNode): Set<string> => {
  const taken = new Set<string>();

  /** Record a declaration's own name, when it has one. */
  const add = (node: TsAstNode | undefined) => {
    const name = (node as NamedDecl | undefined)?.id?.name;

    if (typeof name === 'string') {
      taken.add(name);
    }
  };

  for (const statement of (program as ProgramNode).body ?? []) {
    if (TYPE_NAMESPACE_DECLARATIONS.has(statement.type)) {
      add(statement);
    }

    if (statement.type === 'ImportDeclaration') {
      for (const specifier of (statement as ImportSpecifiersNode).specifiers ?? []) {
        if (typeof specifier.local?.name === 'string') {
          taken.add(specifier.local.name);
        }
      }
    }

    // `import Item = require('./item')` binds `Item` at module scope the same
    // way an ES import specifier does; a generated `type Item` next to it
    // would collide and fail to compile.
    if (statement.type === 'TSImportEqualsDeclaration') {
      add(statement);
    }

    if (statement.type === 'ExportNamedDeclaration') {
      // `export { A }` and `export type { A }` carry a *null* declaration, not
      // an absent one — reading `.type` off it throws and takes the whole rule
      // down for the file.
      const declaration = (statement as DeclarationHolder).declaration ?? null;

      // `export import Item = require('./item')` binds `Item` exactly as the
      // unwrapped form does, so it must be reserved here too.
      if (
        declaration !== null &&
        (TYPE_NAMESPACE_DECLARATIONS.has(declaration.type) || declaration.type === 'TSImportEqualsDeclaration')
      ) {
        add(declaration);
      }
    }

    // `export default interface Foo {}` / `export default type Foo = …` bind
    // `Foo` at module scope exactly as a named export does.
    if (statement.type === 'ExportDefaultDeclaration') {
      const declaration = (statement as DeclarationHolder).declaration ?? null;

      // `export import Item = require('./item')` binds `Item` exactly as the
      // unwrapped form does, so it must be reserved here too.
      if (
        declaration !== null &&
        (TYPE_NAMESPACE_DECLARATIONS.has(declaration.type) || declaration.type === 'TSImportEqualsDeclaration')
      ) {
        add(declaration);
      }
    }
  }

  // Any name the module already *refers* to is unavailable even when nothing
  // here declares it: generating `type Date` next to a `created: Date` member
  // silently rebinds that member to the extracted shape.
  for (const node of descendants(program)) {
    // `interface Other extends EventTarget {}` references a type without a
    // TSTypeReference node; generating that name would silently re-point the
    // heritage clause at the extracted shape.
    if (HERITAGE_NODES.has(node.type)) {
      const root = heritageRoot((node as HeritageNode).expression);

      if (root !== null) {
        taken.add(root);
      }
    }

    const typeName = (node as TypeReferenceNode).typeName;

    if (node.type !== 'TSTypeReference' || typeName === undefined) {
      continue;
    }

    if (typeName.type === 'Identifier' && typeof typeName.name === 'string') {
      taken.add(typeName.name);
    }

    // A qualified reference (`Foo.Bar`, `Foo.Bar.Baz`, …) only ever resolves
    // through its leftmost segment — generating a sibling `type Foo` would
    // shadow that root and invalidate every `Foo.Bar` use in the file.
    if (typeName.type === 'TSQualifiedName') {
      const root = qualifiedNameRoot(typeName);

      if (root !== null) {
        taken.add(root);
      }
    }
  }

  // Well-known globals that nothing in the module happens to reference yet. A
  // generated alias would shadow them for every later edit to the file.
  for (const name of GLOBAL_TYPE_NAMES) {
    taken.add(name);
  }

  return taken;
};

/** An existing top-level alias whose body is the same shape, or null. */
export const findReusableAlias = (
  program: TsAstNode,
  sourceCode: Rule.RuleContext['sourceCode'],
  shape: string
): null | string => {
  for (const statement of (program as ProgramNode).body ?? []) {
    const declaration =
      statement.type === 'ExportNamedDeclaration' ? (statement as DeclarationHolder).declaration : statement;

    if (declaration?.type !== 'TSTypeAliasDeclaration') {
      continue;
    }

    // A generic alias cannot stand in for a bare shape: rewriting the use site
    // to `Box` when the declaration is `Box<T>` does not compile, and a matching
    // body text says nothing about what the parameter resolves to here.
    if (((declaration as TypeParamsHolder).typeParameters?.params ?? []).length > 0) {
      continue;
    }

    const aliased = declaration.typeAnnotation;
    const name = (declaration as NamedDecl).id?.name;

    if (aliased?.type !== 'TSTypeLiteral' || typeof name !== 'string') {
      continue;
    }

    if (normalizeShape(sourceCode, aliased as unknown as Rule.Node) === shape) {
      return name;
    }
  }

  return null;
};

/** First free name: the base, then `Base2`, `Base3`, and so on. */
export const resolveName = (base: string, taken: Set<string>): string => {
  if (!taken.has(base)) {
    return base;
  }

  let suffix = 2;

  while (taken.has(`${base}${suffix}`)) {
    suffix += 1;
  }

  return `${base}${suffix}`;
};
