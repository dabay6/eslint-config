/** One layer in a {@link withArchitecture} graph. */
export type LayerSpec = {
  /** Layer names whose PUBLIC ROOT this layer may import. List its own name to allow importing any peer's root. */
  canImport?: string[];
  /**
   * Generate a `<layer>-internal` element: the root and its own internals may
   * reference each other, but outsiders cannot reach the internals. Needs a
   * `<dir>/(*)/*` path.
   */
  encapsulated?: boolean;
  /**
   * micromatch pattern(s) under `src`. At most one `(*)` capture group is
   * supported (exposed as `name`); `siblings`/`encapsulated` require exactly one,
   * and `encapsulated` additionally requires the pattern to end with `/*`.
   */
  path: string[] | string;
  /** Same-capture top-level files may import each other (for isolated layers that omit themselves from `canImport`). */
  siblings?: boolean;
};
