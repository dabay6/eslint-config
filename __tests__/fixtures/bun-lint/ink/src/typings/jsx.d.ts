/** The JSX this sample uses, declared here because the repository installs no JSX library. */
declare namespace JSX {
  /** What a JSX expression evaluates to. */
  type Element = { readonly kind: 'element' };
  /** The elements this sample uses, with any attributes. */
  type IntrinsicElements = Record<string, Record<string, unknown>>;
}
