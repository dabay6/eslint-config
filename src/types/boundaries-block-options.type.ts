/** Inputs for {@link boundariesBlock}: a pre-built element list + dependencies-rule list. */
export type BoundariesBlockOptions = {
  /** `boundaries/elements` settings value. */
  elements: unknown[];
  /** Name of the factory building the block, e.g. `'withArchitecture'`. Every error the block throws starts with it. */
  factory: string;
  /**
   * Patterns for the paths of files to skip (`boundaries/ignore`), relative to `rootDir`. Not import names. A
   * matching file is skipped both when it is imported and when it does the importing.
   */
  ignore: string[];
  /**
   * Whether imports of files outside `rootDir` go unchecked. `withArchitecture` and `withModularity` set it, because
   * another package's file can look like one of the app's own. `withWorkspace` does not. Default `false`.
   */
  insideRootOnly?: boolean;
  /** Config block name, e.g. `'dabay6/architecture'`. */
  name: string;
  /**
   * The folder patterns are relative to, as an absolute path. It becomes `boundaries/root-path`: its real path with
   * `insideRootOnly`, where it must be a folder on disk, and as given without.
   */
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
