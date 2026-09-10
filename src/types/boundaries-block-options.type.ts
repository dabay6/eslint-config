/** Inputs for {@link boundariesBlock}: a pre-built element list + dependencies-rule list. */
export type BoundariesBlockOptions = {
  /** `boundaries/elements` settings value. */
  elements: unknown[];
  /** Import patterns treated as external (`boundaries/ignore`). */
  ignore: string[];
  /** Config block name, e.g. `'dabay6/architecture'`. */
  name: string;
  /**
   * Absolute path to the tsconfig used to resolve scoped-package imports (e.g.
   * `@ent/core`) to their source file. When set, adds the `import/resolver`
   * typescript setting, which governs how ALL imports resolve to file paths
   * (needed for folder-based workspace element matching too), regardless of
   * the `boundaries/elements` `mode` in use.
   */
  resolverProject?: string;
  /** Anchors `boundaries/root-path` (absolute). */
  rootDir: string;
  /** The `rules` array for `boundaries/dependencies` (each entry: `{ from, allow }` with object selectors). */
  rules: unknown[];
};
