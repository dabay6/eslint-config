import type { WithBaseOptions } from './with-base-options.type.ts';

/** Options for {@link withTypescript}. Extends {@link WithBaseOptions} with the tsconfig root. */
export type WithTypescriptOptions = WithBaseOptions & {
  /**
   * Extend the shared test-file config block (`hsp/tests`): `globs` are extra
   * test-file patterns appended to the defaults (see `TEST_GLOBS`: files under
   * a `__tests__` directory, `*.test.*`, and `*.e2e.*`); `off` is extra rule
   * names set to `'off'` in test files.
   */
  testFiles?: { globs?: string[]; off?: string[] };
  /** Directory containing the project `tsconfig.json` (defaults to `process.cwd()`). */
  tsconfigRootDir?: string;
  /**
   * When `false`, turns off the entire `@typescript-eslint/no-unsafe-*` family
   * (argument, assignment, call, member-access, return) in one flag. Defaults to
   * `true`.
   */
  unsafe?: boolean;
};
