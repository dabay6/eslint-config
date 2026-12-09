/** Options for {@link withModularity}. */
export type WithModularityOptions = {
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /**
   * The tsconfig (or jsconfig) whose `paths` aliases the boundaries plugin
   * follows when it resolves an import to a file, so that an aliased import
   * (`@/billing/internal/calc.ts`) is matched to its module.
   * A relative path resolves under `rootDir`; an absolute path is used as-is. It
   * must name one file. Default: the first of `<rootDir>/tsconfig.json` and
   * `<rootDir>/jsconfig.json` that exists; with neither, imports resolve without
   * a tsconfig, which covers everything except `paths` aliases.
   */
  tsconfigPath?: string;
};
