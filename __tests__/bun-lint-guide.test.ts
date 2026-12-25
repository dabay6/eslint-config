import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

type Manifest = { devDependencies: Record<string, string> };

const guide = fs.readFileSync('site/guide/bun-lint.md', 'utf8');
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8')) as Manifest;

/** The CI workflow's `bun-lint` job, from its key to the next job. */
const job = ci.slice(ci.indexOf('\n  bun-lint:\n'), ci.indexOf('\n  site:\n'));

describe('the bun lint guide', () => {
  test('names the one Bun version this repository checks with (VER-1a)', () => {
    const { bun } = manifest.devDependencies;

    expect(bun).toMatch(/^\d+\.\d+\.\d+$/);
    expect(guide.match(/\bBun \d+\.\d+\.\d+/g)).toEqual([`Bun ${bun}`]);
  });

  test('shows how to read the version of an installed release (VER-1)', () => {
    expect(guide).toContain('npm view @dabay6/eslint-config@<your version> devDependencies.bun');
  });

  test('is linked from the sidebar (GUIDE-1)', () => {
    expect(fs.readFileSync('site/.vitepress/config.mts', 'utf8')).toContain('/guide/bun-lint');
  });
});

describe('the bun lint job in CI (CHECK-8)', () => {
  test('runs the check on Linux and Windows', () => {
    expect(job).toContain('os: [ubuntu-latest, windows-latest]');
    expect(job).toContain('npm run check:bun-lint');
  });

  test('is one the ci job waits for', () => {
    expect(ci).toMatch(/needs: \[[^\]]*\bbun-lint\b[^\]]*\]/);
  });
});
