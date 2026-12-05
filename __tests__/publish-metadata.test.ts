import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

/** The package manifest, as npm publishes it. */
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8')) as {
  bugs?: string;
  description?: string;
  homepage?: string;
  license?: string;
  publishConfig?: Record<string, string>;
  scripts?: Record<string, string>;
};

describe('package metadata for npmjs', () => {
  test('is MIT licensed, with the license text at the root (PKG-1)', () => {
    expect(manifest.license).toBe('MIT');

    const license = fs.readFileSync('LICENSE', 'utf8');

    expect(license.startsWith('MIT License')).toBe(true);
    expect(license).toContain('Remel Pugh');
  });

  test('publishes publicly to npmjs (PKG-2)', () => {
    expect(manifest.publishConfig).toEqual({
      access: 'public',
      registry: 'https://registry.npmjs.org/',
    });
  });

  test('links the docs and the issue tracker, for anyone (PKG-3)', () => {
    expect(manifest.homepage).toBe('https://dabay6.github.io/eslint-config/');
    expect(manifest.bugs).toBe('https://github.com/dabay6/eslint-config/issues');
    expect(manifest.description).not.toContain('dabay6 Node projects');
  });

  test('builds before every pack (PKG-3a)', () => {
    expect(manifest.scripts?.prepack).toBe('npm run build');
  });

  test('maps no scope to GitHub Packages (PKG-4)', () => {
    const npmrc = fs.existsSync('.npmrc') ? fs.readFileSync('.npmrc', 'utf8') : '';

    expect(npmrc).not.toContain('npm.pkg.github.com');
  });
});
