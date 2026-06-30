import type { WithTypescriptOptions } from './with-typescript-options.type.ts';

/** Options for {@link withReact}. */
export type WithReactOptions = WithTypescriptOptions & {
  /**
   * When true, disables `react-refresh/only-export-components`
   * (internal component libraries / non-HMR-entry packages).
   */
  componentLibrary?: boolean;
};
