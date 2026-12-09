/** Inputs for {@link boundariesBlock}: a pre-built element list + dependencies-rule list. */
export type BoundariesBlockOptions = {
  /** `boundaries/elements` settings value. */
  elements: unknown[];
  /** Name of the factory building the block, e.g. `'withArchitecture'`. Every error the block throws starts with it. */
  factory: string;
  /** Import patterns treated as external (`boundaries/ignore`). */
  ignore: string[];
  /** Config block name, e.g. `'dabay6/architecture'`. */
  name: string;
  /** Anchors `boundaries/root-path` (absolute). */
  rootDir: string;
  /** The `rules` array for `boundaries/dependencies` (each entry: `{ from, allow }` with object selectors). */
  rules: unknown[];
  /**
   * The tsconfig (or jsconfig) whose `paths` aliases the `import/resolver`
   * typescript setting follows. That setting governs how ALL imports resolve to
   * file paths, which is what every `boundaries/elements` pattern matches. A
   * relative path resolves under `rootDir`; an absolute path is used as-is. It
   * must name one file that the resolver can load. Default: the first of
   * `<rootDir>/tsconfig.json` and `<rootDir>/jsconfig.json` that exists; with
   * neither, the resolver runs without a tsconfig.
   */
  tsconfigPath?: string;
};
