import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

/** The CI workflow, as text. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');

/** The release workflow, as text. */
const release = fs.readFileSync('.github/workflows/release.yml', 'utf8');

/** The release workflow's publish job, from its key to the end of the file. */
const publish = release.slice(release.indexOf('  publish:'));

describe('workflows without GitHub Packages', () => {
  test('CI needs no GitHub Packages token (CI-1)', () => {
    expect(ci).not.toContain('npm.pkg.github.com');
    expect(ci).not.toContain('packages: read');
  });

  test('release has no GitHub Packages access or token (REL-1)', () => {
    expect(release).not.toContain('npm.pkg.github.com');
    expect(release).not.toContain('packages: write');
    expect(release).not.toContain('NPM_TOKEN');
  });

  test('the publish job can mint an OIDC token, and only read the repo (REL-1, REL-3)', () => {
    expect(publish).toContain('id-token: write');
    expect(publish).toContain('contents: read');
  });

  test('the publish job upgrades npm for trusted publishing (REL-2)', () => {
    expect(publish).toContain('npm install -g npm@11');
  });

  test('the publish job waits for the NPM_PUBLISH variable (REL-4)', () => {
    expect(publish).toMatch(/vars\.NPM_PUBLISH == 'true'/);
  });

  test('the publish job leaves the build to prepack (PKG-3a)', () => {
    expect(publish).not.toContain('npm run build');
  });
});
