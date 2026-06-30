/**
 * A named perfectionist import group: matched by name patterns,
 * positioned relative to builtin/external.
 */
export type NamedImportGroup = {
  /** Group name referenced in the perfectionist `groups` ordering. */
  name: string;
  /** `elementNamePattern` regexes (strings) that select imports into this group. */
  patterns: string[];
  /**
   * `leading` sorts before builtin/external (e.g. react);
   * `internal` sorts after external (e.g. scoped workspace pkgs).
   * Default `internal`.
   */
  position?: 'internal' | 'leading';
};
