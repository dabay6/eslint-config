import type { NamedImportGroup } from './named-import-group.type.ts';

/** Options for {@link withBase}. */
export type WithBaseOptions = {
  /** Extra `internalPattern` regexes classifying imports as `internal`. */
  internalPatterns?: string[];
  /** Caller-supplied named import groups (scoped pkgs, react, …). */
  namedGroups?: NamedImportGroup[];
};
