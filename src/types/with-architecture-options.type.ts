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
};
