import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Where the rule docs live: `src/rules/` at the repository root, the only copy (RULES-1). */
const SOURCE_DIR = fileURLToPath(new URL('../../src/rules/', import.meta.url));

/** Where the site reads its rule pages: `site/rules/`, git-ignored except `index.md` (RULES-1a). */
const TARGET_DIR = fileURLToPath(new URL('../rules/', import.meta.url));

/**
 * Whether a file name is a rule page, rather than the Rules section's own index.
 *
 * @param file - A file name in `src/rules/` or `site/rules/`
 * @returns True for every `.md` file except `index.md`
 */
const isRulePage = (file) => {
  return file.endsWith('.md') && file !== 'index.md';
};

for (const file of fs.readdirSync(TARGET_DIR).filter(isRulePage)) {
  fs.rmSync(path.join(TARGET_DIR, file));
}

for (const file of fs.readdirSync(SOURCE_DIR).filter(isRulePage)) {
  fs.copyFileSync(path.join(SOURCE_DIR, file), path.join(TARGET_DIR, file));
}
