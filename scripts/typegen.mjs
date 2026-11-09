/**
 * Generates the option types of every rule the package bundles (TYP-1) into
 * `src/types/rule-options.generated.ts`: ESLint's core rules, every plugin a
 * factory registers, and the `dabay6/` rules. It builds the factories from the
 * built package, so run it after `npm run build`. With `--check` it writes
 * nothing and fails when the committed file differs from a fresh generation
 * (TYP-2), for example after a dependency update.
 */
import { flatConfigsToRulesDTS } from 'eslint-typegen/core';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  withArchitecture,
  withHtml,
  withInk,
  withPreact,
  withReact,
  withTailwind,
  withVue,
  withZod,
} from '@dabay6/eslint-config';

/** Where the generated types are committed. */
const OUTPUT = fileURLToPath(new URL('../src/types/rule-options.generated.ts', import.meta.url));

/** The repository root, which the factories read their tsconfig and .gitignore from. */
const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url));

/** ESLint's core rules, as a plugin with no prefix so their names stay bare. */
const CORE_RULES = { plugins: { '': { rules: Object.fromEntries(builtinRules.entries()) } } };

/** Every config block the factories build, so every plugin they register is seen. */
const configs = [
  CORE_RULES,
  ...withReact({ tsconfigRootDir: ROOT_DIR }),
  ...withInk({ tsconfigRootDir: ROOT_DIR }),
  ...withPreact({ tsconfigRootDir: ROOT_DIR }),
  ...withVue({ tsconfigRootDir: ROOT_DIR }),
  ...withHtml(),
  ...withZod(),
  ...withTailwind(),
  ...withArchitecture({ rootDir: ROOT_DIR }),
];

/** The generated declarations. `includeAugmentation: false` leaves ESLint's own types untouched. */
const generated = await flatConfigsToRulesDTS(configs, { includeAugmentation: false });

if (process.argv.includes('--check')) {
  /** The committed file, with CRLF line endings normalised so a Windows checkout compares equal. */
  const committed = readFileSync(OUTPUT, 'utf8').replaceAll('\r\n', '\n');

  if (committed === generated) {
    process.stdout.write('rule types are up to date\n');
  } else {
    process.stderr.write('the rule types are out of date: run npm run build, then npm run typegen\n');
    process.exitCode = 1;
  }
} else {
  writeFileSync(OUTPUT, generated);
  process.stdout.write(`wrote ${OUTPUT}\n`);
}
