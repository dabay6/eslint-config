/** Options for {@link withModularity}. */
export type WithModularityOptions = {
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
};
