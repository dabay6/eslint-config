import type { LayerSpec } from './layer-spec.type.ts';

/** Options for {@link withArchitecture}. */
export type WithArchitectureOptions = {
  /** Import patterns treated as external. Default `[]`. */
  ignore?: string[];
  /** The layer graph. Defaults to `DABAY6_ARCHITECTURE_LAYERS`. */
  layers?: Record<string, LayerSpec>;
  /** Anchors `boundaries/root-path` (e.g. `import.meta.dirname`). */
  rootDir: string;
  /** Source root under `rootDir`. Default `'src'`. */
  src?: string;
  /**
   * The tsconfig (or jsconfig) whose `paths` aliases the boundaries plugin
   * follows when it resolves an import to a file, so that an aliased import
   * (`@/store/app.store.ts`) is matched to its layer.
   * A relative path resolves under `rootDir`; an absolute path is used as-is. It
   * must name one file. Default: the first of `<rootDir>/tsconfig.json` and
   * `<rootDir>/jsconfig.json` that exists; with neither, imports resolve without
   * a tsconfig, which covers everything except `paths` aliases.
   */
  tsconfigPath?: string;
};
