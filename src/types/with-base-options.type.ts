import type { NamedImportGroup } from './named-import-group.type.ts';

/** Options for {@link withBase}. */
export type WithBaseOptions = {
  /**
   * When set to `'biome'`, disables the `@stylistic/*` rules a formatter owns
   * (indentation, quotes, line width, spacing) so a Biome-formatted project does
   * not hit unfixable formatting lint errors.
   */
  formatter?: 'biome';
  /** Extra `internalPattern` regexes classifying imports as `internal`. */
  internalPatterns?: string[];
  /** Caller-supplied named import groups (scoped pkgs, react, …). */
  namedGroups?: NamedImportGroup[];
};
