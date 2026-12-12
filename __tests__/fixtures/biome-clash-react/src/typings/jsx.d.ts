/** The JSX the sample component uses, declared here because the sample installs no React types. */
declare namespace JSX {
    /** What a JSX expression evaluates to. */
    type Element = { readonly kind: "element" };
    /** The HTML elements the sample uses, with any attributes. */
    type IntrinsicElements = Record<string, Record<string, unknown>>;
}
