import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';

import { withTypescript } from '@/typescript.ts';

import { lintFixture } from './test-utils.ts';

// Alone in its file: the resolver keeps the first tsconfig it falls back to for the life of the
// process, and Vitest runs each test file apart from the others.

const ROOT = fileURLToPath(new URL('./fixtures/preset-glob-(v2)', import.meta.url));
const PACKAGE = fileURLToPath(new URL('./fixtures/preset-glob-(v2)/packages/web', import.meta.url));

/** `import-x/no-unresolved` messages for `relPath`, linted from inside the package, two folders below the tsconfig. */
const unresolvedErrors = async (relPath: string) => {
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(PACKAGE);

  try {
    const overrideConfig = withTypescript({ tsconfigRootDir: ROOT }) as ESLint.Options['overrideConfig'];
    const messages = await lintFixture(PACKAGE, overrideConfig, relPath);

    const parseErrors = messages.filter((message) => {
      return message.fatal === true;
    });

    expect(parseErrors).toEqual([]);

    return messages.filter((message) => {
      return message.ruleId === 'import-x/no-unresolved';
    });
  } finally {
    cwd.mockRestore();
  }
};

test('resolves an aliased import from below a project folder with a pattern character in its name', async () => {
  expect(await unresolvedErrors('src/good-alias.ts')).toEqual([]);
});

test('still reports an aliased import of a file that does not exist', async () => {
  const messages = await unresolvedErrors('src/bad-alias.ts');

  expect(messages).toHaveLength(1);
  expect(messages[0].message).toContain('~web/missing.ts');
});
