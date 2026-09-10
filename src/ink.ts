import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { NamedImportGroup } from './types/named-import-group.type.ts';
import type { WithInkOptions } from './types/with-ink-options.type.ts';

import { jsxRules } from './jsx-rules.ts';
import { withTypescript } from './typescript.ts';

/** Leading import groups hoisting `react` and `ink` above other imports. */
const INK_GROUPS: NamedImportGroup[] = [
  { name: 'react', patterns: ['^react$'], position: 'leading' },
  { name: 'ink', patterns: ['^ink$', '^ink-.+'], position: 'leading' },
];

/**
 * ESLint preset for Ink (React rendered to the terminal). Extends the TypeScript
 * preset with the shared JSX rules and hoists `react`/`ink` imports. Unlike
 * {@link withReact} it carries no `react-refresh` (no HMR) and no DOM
 * testing-library (Ink uses `ink-testing-library`, which has no ESLint plugin).
 *
 * @param options - The same options as {@link withTypescript}.
 * @returns A typescript-eslint flat-config array.
 */
export const withInk = ({ namedGroups = [], overrides, ...options }: WithInkOptions = {}): ConfigArray => {
  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config(
    ...withTypescript({ ...options, namedGroups: [...INK_GROUPS, ...namedGroups] }),
    ...jsxRules,
    // Final block: withInk owns `dabay6/overrides` (not passed down to withTypescript).
    ...(overrides ? [{ name: 'dabay6/overrides', rules: overrides }] : [])
  );
};
