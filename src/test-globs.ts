/**
 * Glob patterns matching test files, used to scope the shared test-file config
 * block (`dabay6/tests`), the `testFiles` factory option, and the `relaxTests`
 * appended block — a single source of truth so they never diverge.
 */
export const TEST_GLOBS = ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}', '**/*.e2e.{ts,tsx}'];
