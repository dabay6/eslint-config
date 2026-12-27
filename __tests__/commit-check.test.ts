import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

/** The CI workflow, as text. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');

/** The job that runs the check of `@dabay6/commit-config`, from its key to the next job's. */
const job = ci.slice(ci.indexOf('  commits:\n'), ci.indexOf('  bun-lint:\n'));

describe('CI checks the spelling and the commit messages', () => {
  test('with the one command of the package (CI-1)', () => {
    expect(job).toContain('      - run: npx --no-install dabay6-commit-config check\n');
  });

  test('with the whole history, which the check of the messages reads (CI-1)', () => {
    expect(job).toContain('          fetch-depth: 0\n');
  });

  test('in a job the required one waits for (CI-2)', () => {
    expect(ci).toMatch(/^ {4}needs: \[.*\bcommits\b.*\]$/mu);
  });
});
