import fs from 'node:fs';
import { expect, test } from 'vitest';

test('the lock file resolves nothing from GitHub Packages (PKG-5)', () => {
  const lock = fs.readFileSync('package-lock.json', 'utf8');

  expect(lock).not.toContain('npm.pkg.github.com');
});

test('the lock file resolves biome-config from npmjs, whatever its version (PKG-5, PIN-2)', () => {
  const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')) as {
    packages: Record<string, { resolved?: string } | undefined>;
  };

  expect(lock.packages['node_modules/@dabay6/biome-config']?.resolved).toMatch(
    /^https:\/\/registry\.npmjs\.org\/@dabay6\/biome-config\/-\/biome-config-/
  );
});
