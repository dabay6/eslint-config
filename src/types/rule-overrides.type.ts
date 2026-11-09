import type { Linter } from 'eslint';

import type { RuleOptions } from './rule-options.generated.ts';

/**
 * The rules an `overrides` option takes: every rule the package bundles, with its options typed, and
 * any other rule name with any options. A known rule name autocompletes and its options are checked; a
 * rule from a plugin the package doesn't bundle, or a whole `Linter.RulesRecord`, is accepted as before.
 * A misspelled rule name is not caught here; ESLint rejects it when it loads the config.
 */
export type RuleOverrides = Linter.RulesRecord & RuleOptions;
