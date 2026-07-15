import type { Linter } from 'eslint';

/** Options for {@link withZod}. */
export type WithZodOptions = {
  /** Extra rule overrides applied last (win over the curated set). */
  overrides?: Linter.RulesRecord;
  /**
   * Zod major version. `4` (default) adds the v4 preference/deprecation rules on
   * top of the version-agnostic correctness core; `3` enables only the core.
   */
  version?: 3 | 4;
};
