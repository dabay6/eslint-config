import type { WithTypescriptOptions } from './with-typescript-options.type.ts';

/** Options for {@link withPreact}. */
export type WithPreactOptions = WithTypescriptOptions & {
  /**
   * When true, disables `react-refresh/only-export-components` for Preact
   * component libraries that are not HMR (Prefresh) entry points.
   */
  componentLibrary?: boolean;
};
