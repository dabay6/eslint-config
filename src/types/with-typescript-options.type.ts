import type { WithBaseOptions } from './with-base-options.type.ts';

/** Options for {@link withTypescript}. Extends {@link WithBaseOptions} with the tsconfig root. */
export type WithTypescriptOptions = WithBaseOptions & {
  /**
   * Scope a secondary `parserOptions.project` to arbitrary file subsets — e.g.
   * `[{ files: ['vite-plugins/**'], project: 'tsconfig.node.json' }]`.
   * Each entry's `project` is resolved relative to `tsconfigRootDir`. Emitted
   * after the test-file project block, so an explicit override wins. Targets
   * TypeScript files: scope `files` globs to `.ts`/`.tsx` (a glob that also
   * matches `.js`/`.mjs` sets `parserOptions.project` on them without the
   * type-aware parser, so the project is effectively ignored there).
   */
  projectOverrides?: ProjectOverride[];
  /**
   * Extend the shared test-file config block (`hsp/tests`): `globs` are extra
   * test-file patterns appended to the defaults (see `TEST_GLOBS`: files under
   * a `__tests__` directory, `*.test.*`, and `*.e2e.*`); `off` is extra rule
   * names set to `'off'` in test files; `project` scopes a secondary
   * `parserOptions.project` (relative to `tsconfigRootDir`) to the test files.
   */
  testFiles?: TestFiles;
  /** Directory containing the project `tsconfig.json` (defaults to `process.cwd()`). */
  tsconfigRootDir?: string;
  /**
   * When `false`, turns off the entire `@typescript-eslint/no-unsafe-*` family
   * (argument, assignment, call, member-access, return) in one flag. Defaults to
   * `true`.
   */
  unsafe?: boolean;
};

/** Shape of `projectOverrides` in {@link WithTypescriptOptions}. */
type ProjectOverride = { files: string[]; project: string };

/** Shape of `testFiles` in {@link WithTypescriptOptions}. */
type TestFiles = { globs?: string[]; off?: string[]; project?: string };
