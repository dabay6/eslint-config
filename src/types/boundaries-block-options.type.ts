/** Inputs for {@link boundariesBlock}: a pre-built element list + dependencies-rule list. */
export type BoundariesBlockOptions = {
  /** `boundaries/elements` settings value. */
  elements: unknown[];
  /** Import patterns treated as external (`boundaries/ignore`). */
  ignore: string[];
  /** Config block name, e.g. `'hsp/architecture'`. */
  name: string;
  /** Anchors `boundaries/root-path` (absolute). */
  rootDir: string;
  /** The `rules` array for `boundaries/dependencies` (each entry: `{ from, allow }` with object selectors). */
  rules: unknown[];
};
