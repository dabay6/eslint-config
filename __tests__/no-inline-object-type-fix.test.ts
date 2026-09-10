import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';

import rule from '@/rules/no-inline-object-type.ts';

// Wire ESLint's RuleTester to vitest's test framework (vitest globals are off).
// eslint's types don't declare afterAll but it is settable at runtime.
(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  },
});

// RuleTester applies a single fix pass, so every `output` below is the result of
// one pass. Sibling shapes in one type therefore take one pass each; real
// `eslint --fix` runs converge over multiple passes.
ruleTester.run('no-inline-object-type (fixer)', rule, {
  invalid: [
    // Property signature — the dominant case. Helper is inserted *after* the
    // declaration because perfectionist/sort-modules requires exports first.
    {
      code: 'type T = { a: { b: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type T = { a: A };

/** Shape of \`a\` in {@link T}. */
type A = { b: number };`,
    },
    // Exported alias — insertion anchors on the whole export statement.
    {
      code: 'export type T = { a: { b: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { a: A };

/** Shape of \`a\` in {@link T}. */
type A = { b: number };`,
    },
    // Array-typed member — the helper name is singularized.
    {
      code: 'type T = { items: { id: string }[] };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type T = { items: Item[] };

/** Shape of \`items\` in {@link T}. */
type Item = { id: string };`,
    },
    // Optional member keeps its `?`; only the literal is replaced.
    {
      code: 'type T = { a?: { b: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type T = { a?: A };

/** Shape of \`a\` in {@link T}. */
type A = { b: number };`,
    },
    // Interface bodies work the same way.
    {
      code: 'interface I { a: { b: number } }',
      errors: [{ messageId: 'nested' }],
      filename: 'i.type.ts',
      output: `interface I { a: A }

/** Shape of \`a\` in {@link I}. */
type A = { b: number };`,
    },
    // An existing alias with an identical body is reused — nothing is inserted.
    {
      code: `type Login = { login: string };
type T = { author: { login: string } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type Login = { login: string };
type T = { author: Login };`,
    },
    // Reuse ignores whitespace differences between the two bodies.
    {
      code: `type Login = { login: string };
type T = { author: {   login:  string } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type Login = { login: string };
type T = { author: Login };`,
    },
    // Reuse must NOT ignore whitespace *inside* a string literal — collapsing
    // it would silently change the accepted literal (`'a b'` vs `'a  b'`).
    {
      code: `type Existing = { value: 'a b' };
type T = { item: { value: 'a  b' } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type Existing = { value: 'a b' };
type T = { item: Item };

/** Shape of \`item\` in {@link T}. */
type Item = { value: 'a  b' };`,
    },
    // Name collision falls back to a numeric suffix.
    {
      code: `type A = string;
type T = { a: { b: number } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type A = string;
type T = { a: A2 };

/** Shape of \`a\` in {@link T}. */
type A2 = { b: number };`,
    },
    // An imported name counts as taken.
    {
      code: `import type { A } from './a.type.ts';
type T = { a: { b: number }; other: A };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `import type { A } from './a.type.ts';
type T = { a: A2; other: A };

/** Shape of \`a\` in {@link T}. */
type A2 = { b: number };`,
    },
    // Two separate declarations deriving the same base name are fixed in ONE
    // pass (their edit ranges do not overlap), so names must be claimed across
    // reports — otherwise both emit `type Foo` and the output does not compile.
    {
      code: `type A = { foo: { x: number } };
type B = { foo: { y: number } };`,
      errors: [{ messageId: 'nested' }, { messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type A = { foo: Foo };

/** Shape of \`foo\` in {@link A}. */
type Foo = { x: number };
type B = { foo: Foo2 };

/** Shape of \`foo\` in {@link B}. */
type Foo2 = { y: number };`,
    },
    // A generic alias must never be reused: `Box` needs a type argument, so
    // rewriting the use site to bare `Box` would not compile.
    {
      code: `type Box<T> = { value: T };
type T = string;
export type Thing = { item: { value: T } };`,
      errors: [{ messageId: 'nested' }],
      filename: 'thing.type.ts',
      output: `type Box<T> = { value: T };
type T = string;
export type Thing = { item: Item };

/** Shape of \`item\` in {@link Thing}. */
type Item = { value: T };`,
    },
    // A same-named type parameter in scope at the use site shadows a
    // top-level alias: reusing `A` for `type T<A> = { author: { login: string } }`
    // would resolve to T's generic parameter, not the top-level `type A`, and
    // change what the type means. The fix must fall back to a fresh name.
    {
      code: `type A = { login: string };
type T<A> = { author: { login: string } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type A = { login: string };
type T<A> = { author: Author };

/** Shape of \`author\` in {@link T}. */
type Author = { login: string };`,
    },
    // A generic argument inside a type member is a nested shape, not a value
    // position — it must report `nested` and be extractable.
    {
      code: 'export type Row = { author: Array<{ login: string }> };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { author: Array<Author> };

/** Shape of \`author\` in {@link Row}. */
type Author = { login: string };`,
    },
    // Array-like generics singularize the same way `Foo[]` does.
    {
      code: 'export type Row = { authors: Array<{ login: string }> };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { authors: Array<Author> };

/** Shape of \`authors\` in {@link Row}. */
type Author = { login: string };`,
    },
    // Conditional types are transparent: previously this reported nothing.
    {
      code: 'export type Row = { value: C extends D ? { x: number } : number };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { value: C extends D ? Value : number };

/** Shape of \`value\` in {@link Row}. */
type Value = { x: number };`,
    },
    // Indexed-access types are transparent too.
    {
      code: 'export type Row = { v: ({ value: string })[\'value\'] };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { v: (V)['value'] };

/** Shape of \`v\` in {@link Row}. */
type V = { value: string };`,
    },
    // A class occupies the type namespace, so the generated name must dodge it.
    {
      code: `class Item {}
export type Row = { items: { id: string }[] };`,
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `class Item {}
export type Row = { items: Item2[] };

/** Shape of \`items\` in {@link Row}. */
type Item2 = { id: string };`,
    },
    // A referenced ambient global must not be shadowed by the generated alias.
    {
      code: 'export type Row = { date: { ts: string }; created: Date };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { date: Date2; created: Date };

/** Shape of \`date\` in {@link Row}. */
type Date2 = { ts: string };`,
    },
    // A qualified type reference (`Foo.Bar`) only resolves through its root —
    // the generated alias must dodge that root, not just a bare `Foo` reference.
    {
      code: 'export type Row = { foo: { id: string }; other: Foo.Bar };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { foo: Foo2; other: Foo.Bar };

/** Shape of \`foo\` in {@link Row}. */
type Foo2 = { id: string };`,
    },
    // An *unreferenced* DOM global must not be shadowed either. In a script
    // file (no import/export anywhere), a generated `type Window` is not a
    // local shadow — it is a second, conflicting global `Window` that fails
    // to compile against the default `lib.dom` typings.
    {
      code: 'type T = { window: { value: string } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type T = { window: Window2 };

/** Shape of \`window\` in {@link T}. */
type Window2 = { value: string };`,
    },
    // A built-in utility type (`Partial<T>`) must not be shadowed even when
    // nothing in the module references it yet.
    {
      code: 'export type Row = { partial: { id: string } };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export type Row = { partial: Partial2 };

/** Shape of \`partial\` in {@link Row}. */
type Partial2 = { id: string };`,
    },
    // `export { X }` carries a null declaration; reading `.type` off it used to
    // crash the whole rule for the file.
    {
      code: `type Helper = { a: number };
type Row = { nested: { b: number } };
export type { Helper, Row };`,
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `type Helper = { a: number };
type Row = { nested: Nested };

/** Shape of \`nested\` in {@link Row}. */
type Nested = { b: number };
export type { Helper, Row };`,
    },
    // A generic inside a mapped-type value is nested, not a value position.
    // The mapped type holds its value directly, with no TSTypeAnnotation.
    {
      code: 'type M = { [K in Keys]: Array<{ a: number }> };',
      errors: [{ messageId: 'nested' }],
      filename: 'm.type.ts',
      output: null,
    },
    // `export default interface Foo {}` is a top-level export wrapper exactly
    // like `export type Foo = …` — the fix must not be withheld just because
    // the export is a default one.
    {
      code: 'export default interface Foo { a: { b: number } }',
      errors: [{ messageId: 'nested' }],
      filename: 'foo.type.ts',
      output: `export default interface Foo { a: A }

/** Shape of \`a\` in {@link Foo}. */
type A = { b: number };`,
    },
    // `import Item = require('./item')` binds `Item` at module scope; the
    // generated helper must dodge it rather than emit a colliding `type Item`.
    {
      code: `import Item = require('./item');
type T = { items: { id: string }[] };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `import Item = require('./item');
type T = { items: Item2[] };

/** Shape of \`items\` in {@link T}. */
type Item2 = { id: string };`,
    },
    // A tuple member label (`TSNamedTupleMember`) is a transparent wrapper —
    // the owning property key ("item") still names the extracted helper, not
    // the tuple element's own label ("entry").
    {
      code: 'type T = { item: [entry: { id: string }] };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type T = { item: [entry: Item] };

/** Shape of \`item\` in {@link T}. */
type Item = { id: string };`,
    },
    // A rest element in a tuple (`TSRestType`) is transparent too.
    {
      code: 'type T = { items: [...{ id: string }[]] };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type T = { items: [...Item[]] };

/** Shape of \`items\` in {@link T}. */
type Item = { id: string };`,
    },
    // Sibling shapes under one declaration now share ONE aggregated fix, so a
    // single pass clears them all. Per-literal fixes overlapped at the shared
    // insertion point, capping progress at one shape per pass.
    {
      code: 'export type Many = { a: { v: 1 }; b: { v: 2 }; c: { v: 3 } };',
      errors: [{ messageId: 'nested' }, { messageId: 'nested' }, { messageId: 'nested' }],
      filename: 'many.type.ts',
      output: `export type Many = { a: A; b: B; c: C };

/** Shape of \`a\` in {@link Many}. */
type A = { v: 1 };

/** Shape of \`b\` in {@link Many}. */
type B = { v: 2 };

/** Shape of \`c\` in {@link Many}. */
type C = { v: 3 };`,
    },
    // Identical sibling shapes collapse to one helper within the same fix.
    {
      code: 'export type Pair = { a: { v: 1 }; b: { v: 1 } };',
      errors: [{ messageId: 'nested' }, { messageId: 'nested' }],
      filename: 'pair.type.ts',
      output: `export type Pair = { a: A; b: A };

/** Shape of \`a\` in {@link Pair}. */
type A = { v: 1 };`,
    },
    // A name cached from an earlier declaration in the same fix must not be
    // reused when the *later* declaration's own type parameter shadows it —
    // `B`'s `Foo` would resolve to its generic parameter, not the top-level
    // alias, silently changing what `foo` means. The fix must fall back to a
    // second, differently-named helper for the same shape.
    {
      code: `type A = { foo: { x: number } };
type B<Foo> = { foo: { x: number } };`,
      errors: [{ messageId: 'nested' }, { messageId: 'nested' }],
      filename: 't.type.ts',
      output: `type A = { foo: Foo };

/** Shape of \`foo\` in {@link A}. */
type Foo = { x: number };
type B<Foo> = { foo: Foo2 };

/** Shape of \`foo\` in {@link B}. */
type Foo2 = { x: number };`,
    },
    // A type-signature parameter is a nested member shape, not a value position.
    {
      code: 'export type T = { m(opts: { a: number }): void };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    {
      code: 'export interface I { (opts: { a: number }): void }',
      errors: [{ messageId: 'nested' }],
      filename: 'i.type.ts',
      output: null,
    },
    // An imported qualified generic is still inside the type body.
    {
      code: 'export type T = { p: import(\'./m\').Box<{ a: number }> };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { p: import('./m').Box<P> };

/** Shape of \`p\` in {@link T}. */
type P = { a: number };`,
    },
    // `export import X = require(...)` binds X, so the helper must dodge it.
    {
      code: `export import Item = require('./item');
export type Row = { items: { id: string }[] };`,
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: `export import Item = require('./item');
export type Row = { items: Item2[] };

/** Shape of \`items\` in {@link Row}. */
type Item2 = { id: string };`,
    },
    // A trailing comment belongs to the declaration it follows, not to the
    // helper inserted after it.
    {
      code: 'export type T = { a: { v: 1 } }; // keep me',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { a: A }; // keep me

/** Shape of \`a\` in {@link T}. */
type A = { v: 1 };`,
    },
    // A heritage clause reserves the name it references.
    {
      code: `interface Other extends EventTarget {}
export type T = { eventTarget: { a: number } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `interface Other extends EventTarget {}
export type T = { eventTarget: EventTarget2 };

/** Shape of \`eventTarget\` in {@link T}. */
type EventTarget2 = { a: number };`,
    },
    // `ReadonlyArray` is a standard global, so the helper must dodge it.
    {
      code: 'export type T = { readonlyArrays: { id: string }[] };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { readonlyArrays: ReadonlyArray2[] };

/** Shape of \`readonlyArrays\` in {@link T}. */
type ReadonlyArray2 = { id: string };`,
    },
    // A type predicate wraps the annotation in an extra layer.
    {
      code: 'export interface I { has(x: unknown): x is { valid: true } }',
      errors: [{ messageId: 'nested' }],
      filename: 'i.type.ts',
      output: null,
    },
    // Optional tuple elements are transparent.
    {
      code: 'export type T = { items: [{ id: string }?] };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { items: [Item?] };

/** Shape of \`items\` in {@link T}. */
type Item = { id: string };`,
    },
    // A generic argument in a signature parameter is nested, not a value position.
    {
      code: 'export type T = { m(arg: Array<{ a: number }>): void };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    // A shape closing over a sibling `infer` cannot be hoisted.
    {
      code: 'export type T = { result: X extends infer U ? { value: U } : never };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    // A next-line directive targets what follows it, so the helper must not be
    // inserted between the directive and its target.
    {
      code: `export type T = { a: { v: 1 } }; // @ts-expect-error
export type U = { b: number };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { a: A };

/** Shape of \`a\` in {@link T}. */
type A = { v: 1 }; // @ts-expect-error
export type U = { b: number };`,
    },
    // An ordinary trailing comment still belongs to the declaration it follows.
    {
      code: `export type T = { a: { v: 1 } }; // keep me
export type U = { b: number };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `export type T = { a: A }; // keep me

/** Shape of \`a\` in {@link T}. */
type A = { v: 1 };
export type U = { b: number };`,
    },
    // A qualified heritage clause reserves its root, not just a bare name.
    {
      code: `interface Other extends Namespace.Base {}
export type T = { namespace: { a: 1 } };`,
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: `interface Other extends Namespace.Base {}
export type T = { namespace: Namespace2 };

/** Shape of \`namespace\` in {@link T}. */
type Namespace2 = { a: 1 };`,
    },
    // ---- Reported, but deliberately NOT fixed ----
    // Ineligible file: a new top-level type there would violate
    // no-type-outside-type-file.
    {
      code: 'type T = { a: { b: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 'helpers.ts',
      output: null,
    },
    // The shape closes over a type parameter; hoisting it would lose `T`.
    {
      code: 'type W<TValue> = { i: { v: TValue } };',
      errors: [{ messageId: 'nested' }],
      filename: 'w.type.ts',
      output: null,
    },
    // `infer` and `this` are meaningless once hoisted.
    {
      code: 'type T<U> = { a: { b: U extends infer E ? E : never } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    {
      code: 'type T = { a: { m(): this } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    // Non-property positions: any derived name would be a guess.
    {
      code: 'type T = { m(): { a: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    {
      code: 'type T = { [k: string]: { a: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    {
      code: 'type M = { [K in Keys]: { a: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 'm.type.ts',
      output: null,
    },
    {
      code: 'type F = () => { a: number };',
      errors: [{ messageId: 'nested' }],
      filename: 'f.type.ts',
      output: null,
    },
    // A key carrying a comment terminator would close the generated JSDoc.
    {
      code: 'export type Row = { \'foo*/bar\': { a: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 'row.type.ts',
      output: null,
    },
    // A generic argument in a genuine value position stays `inline`.
    {
      code: 'const rows = parse() as Array<{ id: string }>;',
      errors: [{ data: { position: 'a generic type argument' }, messageId: 'inline' }],
      filename: 'row.type.ts',
      output: null,
    },
    // A derived name ending in `Type` would violate no-type-suffix-in-name.
    {
      code: 'type T = { fooType: { b: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    // A string-literal key starting with a digit PascalCases to a name that
    // still starts with a digit (`'123-items'` -> `123Items`), which is not a
    // valid identifier; the fix must be withheld rather than emit `type
    // 123Items = ...`, which does not parse.
    {
      code: 'type T = { \'123-items\': { b: number } };',
      errors: [{ messageId: 'nested' }],
      filename: 't.type.ts',
      output: null,
    },
    // A non-top-level declaration has no safe insertion anchor.
    {
      code: 'function f() { type T = { a: { b: number } }; return null as unknown as T; }',
      errors: [{ messageId: 'nested' }],
      filename: 'f.type.ts',
      output: null,
    },
    // The value-position `inline` message is never fixable — its remedy is a new file.
    {
      code: 'let x: { a: number };',
      errors: [{ messageId: 'inline' }],
      filename: 'x.type.ts',
      output: null,
    },
  ],
  valid: [],
});
