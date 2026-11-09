import type { RuleOverrides } from './rule-overrides.type.ts';

/** Options for {@link withZod}. */
export type WithZodOptions = {
  /** Extra rule overrides applied last (win over the curated set). */
  overrides?: RuleOverrides;
  /**
   * Zod major version. `4` (default) adds the v4 preference/deprecation rules on
   * top of the version-agnostic correctness core; `3` enables only the core.
   */
  version?: 3 | 4;
};
