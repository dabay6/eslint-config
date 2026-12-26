import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

/** The Dependabot config, as text. */
const config = fs.readFileSync('.github/dependabot.yml', 'utf8');

/** The two packages Dependabot moves, as the config's lists name them. */
const PAIR = ['"@biomejs/biome"', '"@dabay6/biome-config"'];

describe('Dependabot keeps biome-config and Biome up to date', () => {
  test('checks the root package once a week (BOT-1)', () => {
    expect(config.match(/package-ecosystem:/g)).toHaveLength(1);
    expect(config).toContain('  - package-ecosystem: npm\n    directory: /\n    schedule:\n      interval: weekly\n');
  });

  test('proposes the pair and nothing else (BOT-1)', () => {
    const allow = config.slice(config.indexOf('    allow:\n'), config.indexOf('    ignore:\n'));
    const names = [...allow.matchAll(/dependency-name: (?<name>.+)/g)].map((match) => {
      return match.groups?.name;
    });

    expect(names).toEqual(PAIR);
  });

  test('never proposes a new Biome major (BOT-1a)', () => {
    expect(config).toContain(
      '    ignore:\n      - dependency-name: "@biomejs/biome"\n        update-types: ["version-update:semver-major"]\n'
    );
  });

  test('moves the pair in one pull request (BOT-2)', () => {
    const patterns = PAIR.map((name) => {
      return `          - ${name}\n`;
    }).join('');

    expect(config).toContain(`    groups:\n      biome:\n        patterns:\n${patterns}`);
  });

  test('commits as a chore, which publishes no release (BOT-3)', () => {
    expect(config).toContain('    commit-message:\n      prefix: chore\n');
  });

  test('keeps the exact pins (BOT-5)', () => {
    expect(config).toContain('    versioning-strategy: increase\n');
  });

  // Dependabot runs the npm that `packageManager` names, else its own newest. npm 12 leaves out lock file entries that
  // npm 10 needs, so `npm ci` failed on Dependabot's first pull request.
  test('writes the lock file with the npm major CI installs with', () => {
    const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
    const nodeMajors = [...ci.matchAll(/node(?:-version)?: \[?(?<major>\d+)/g)].map((match) => {
      return match.groups?.major;
    });
    const { packageManager } = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { packageManager?: string };

    // Node 22 ships npm 10. When CI moves to another Node, pin the npm that one ships.
    expect(new Set(nodeMajors)).toEqual(new Set(['22']));
    expect(packageManager).toMatch(/^npm@10\.\d+\.\d+$/);
  });
});
