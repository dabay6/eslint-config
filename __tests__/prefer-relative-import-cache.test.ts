import tsParser from '@typescript-eslint/parser';
import { Linter } from 'eslint';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { resolveAliasMap } from '@/alias-map.ts';
import rule from '@/rules/prefer-relative-import.ts';

const APP_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'relative-import-app');
const APP = resolveAliasMap(APP_ROOT);

/** A target created and removed by these tests, so it is absent on the first probe. */
const TRANSIENT = path.join(APP_ROOT, 'src', 'utilities', 'types', 'transient.type.ts');

/** Lint one root-relative import of the transient target from `src/utilities/index.ts`. */
const lintTransientImport = () => {
  const linter = new Linter();

  return linter.verify(
    'import type { Transient } from \'/src/utilities/types/transient.type\';\n',
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser: tsParser },
        plugins: { dabay6: { rules: { 'prefer-relative-import': rule } } },
        rules: {
          'dabay6/prefer-relative-import': [
            'error',
            { aliases: APP.aliases, baseUrl: APP.baseUrl, rootDir: APP.rootDir },
          ],
        },
      },
    ],
    { filename: `${APP.rootDir}/src/utilities/index.ts` }
  );
};

describe('prefer-relative-import existence cache', () => {
  afterEach(() => {
    vi.restoreAllMocks();

    if (fs.existsSync(TRANSIENT)) {
      fs.unlinkSync(TRANSIENT);
    }
  });

  test('a target created after a negative probe is picked up once the cache entry expires', () => {
    const start = Date.now();
    const now = vi.spyOn(Date, 'now').mockReturnValue(start);

    // The target does not exist yet, so nothing is reported and `false` is cached.
    expect(lintTransientImport()).toHaveLength(0);

    fs.writeFileSync(TRANSIENT, 'export type Transient = { id: string };\n');

    // Still inside the cache window: the stale negative is intentionally reused.
    expect(lintTransientImport()).toHaveLength(0);

    // Past the window, the probe runs again and the now-real file is seen. Without
    // expiry this stays 0 forever in a long-lived ESLint server.
    now.mockReturnValue(start + 60_000);

    const messages = lintTransientImport();

    expect(messages).toHaveLength(1);
    expect(messages[0].messageId).toBe('preferRelative');
  });
});
