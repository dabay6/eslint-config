import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, test } from 'vitest';

import { BOUNDARIES_LOADER, IMPORT_X_LOADER, resolverKey } from '@/resolver-key.ts';

/** A folder that finds the resolver by name, as every folder in this repository does. */
const INSIDE = fileURLToPath(new URL('.', import.meta.url));
/** A folder with no `node_modules` in it or above it. */
const OUTSIDE = fs.mkdtempSync(path.join(tmpdir(), 'resolver-key-'));

afterAll(() => {
  fs.rmSync(OUTSIDE, { recursive: true });
});

describe('resolverKey', () => {
  test('is the name when the project finds the resolver', () => {
    expect(resolverKey(INSIDE, path.join(OUTSIDE, 'plugin.js'))).toBe('typescript');
  });

  test.each([IMPORT_X_LOADER, BOUNDARIES_LOADER])('is the name when the plugin finds the resolver: %s', (loader) => {
    expect(resolverKey(OUTSIDE, loader)).toBe('typescript');
  });

  test('is the path of the resolver when neither finds it', () => {
    const key = resolverKey(OUTSIDE, path.join(OUTSIDE, 'plugin.js'));

    expect(path.isAbsolute(key)).toBe(true);
    expect(key).toContain('eslint-import-resolver-typescript');
    expect(fs.existsSync(key)).toBe(true);
  });
});
