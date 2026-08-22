import type { Linter } from 'eslint';

import type { NamedImportGroup } from './named-import-group.type.ts';

/** Options for {@link withBase}. */
export type WithBaseOptions = {
  /**
   * When set to `'biome'`, disables the `@stylistic/*` rules a formatter owns
   * (indentation, quotes, line width, spacing) so a Biome-formatted project does
   * not hit unfixable formatting lint errors.
   */
  formatter?: 'biome';
  /**
   * Tune the base `id-length` rule. `exceptions` are concatenated onto the
   * defaults (`['_', 'a', 'b', 'e', 'g', 'i', 'r']`); `min` overrides the
   * default of `2`.
   */
  idLength?: IdLength;
  /** Extra `internalPattern` regexes classifying imports as `internal`. */
  internalPatterns?: string[];
  /** Caller-supplied named import groups (scoped pkgs, react, …). */
  namedGroups?: NamedImportGroup[];
  /**
   * Extra rules merged as the **final** config block (`hsp/overrides`), so they
   * win last (flat-config is last-wins). The universal, typed escape hatch for
   * arbitrary per-consumer rule-severity changes. The factory you call owns this
   * block; inner factory calls do not re-append it.
   */
  overrides?: Linter.RulesRecord;
};

/** Shape of `idLength` in {@link WithBaseOptions}. */
type IdLength = { exceptions?: string[]; min?: number };
