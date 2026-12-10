import fs from 'node:fs';
import { expect, test } from 'vitest';

test('the lock file resolves nothing from GitHub Packages (PKG-5)', () => {
  const lock = fs.readFileSync('package-lock.json', 'utf8');

  expect(lock).not.toContain('npm.pkg.github.com');
  expect(lock).toContain('https://registry.npmjs.org/@dabay6/biome-config/-/biome-config-1.3.0.tgz');
});
