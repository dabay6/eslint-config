import type { Rule } from 'eslint';

/**
 * Called with each statically known module specifier in a file: the node that holds it (a string or
 * template literal) and its text.
 */
export type SpecifierCheck = (source: Rule.Node, specifier: string) => void;
