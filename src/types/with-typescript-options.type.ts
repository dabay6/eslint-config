import type { WithBaseOptions } from './with-base-options.type.ts';

/** Options for {@link withTypescript}. Extends {@link WithBaseOptions} with the tsconfig root. */
export type WithTypescriptOptions = WithBaseOptions & {
  /** Directory containing the project `tsconfig.json` (defaults to `process.cwd()`). */
  tsconfigRootDir?: string;
};
