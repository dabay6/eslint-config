/**
 * The name referenced by a heritage clause: a bare identifier, or — for a
 * qualified name such as `Namespace.Base` — a member expression whose `object`
 * chain ends at the root. Note this is a MemberExpression, not the
 * TSQualifiedName that qualified *type references* use.
 */
export type HeritageExpression = { name?: string; object?: HeritageExpression; type?: string };
