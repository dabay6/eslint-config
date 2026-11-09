import type { FlatConfig } from '@typescript-eslint/utils/ts-eslint';
import { type Config, includeIgnoreFile } from 'eslint/config';
import path from 'node:path';

/** The name of the config block that holds the project's `.gitignore` patterns. */
const GITIGNORE_BLOCK_NAME = 'dabay6/gitignore';

/**
 * Reads an ignore file into a global-ignores block anchored at the file's folder.
 *
 * @param file - The absolute path of the ignore file
 * @returns The block, or undefined when the file or its folder does not exist
 * @throws {Error} When the file exists but can't be read, with its path in the message
 */
const readIgnoreFile = (file: string): Config | undefined => {
  try {
    return includeIgnoreFile(file, { gitignoreResolution: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw new Error(`[@dabay6/eslint-config] Could not read ${file}`, { cause: error });
  }
};

/**
 * The global-ignores block for the `.gitignore` in `rootDir`. Its patterns match relative to
 * `rootDir`, as git reads them, wherever the consumer's `eslint.config.*` sits. Only that one file is
 * read: nested `.gitignore` files and `.git/info/exclude` are not.
 *
 * @param rootDir - The project root (`tsconfigRootDir`)
 * @returns One block, or none when the file is missing or has no patterns
 * @throws {Error} When the file exists but can't be read, with its path in the message
 */
export const gitignoreBlocks = (rootDir: string): FlatConfig.Config[] => {
  const block = readIgnoreFile(path.join(path.resolve(rootDir), '.gitignore'));
  const ignores = block?.ignores ?? [];

  return ignores.length === 0 ? [] : [{ basePath: block?.basePath, ignores, name: GITIGNORE_BLOCK_NAME }];
};
