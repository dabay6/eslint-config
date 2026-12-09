import type { ESLint } from 'eslint';
import {
  normalizeOptions,
  resolve as resolveWithTypescript,
  type TypeScriptResolverOptions,
} from 'eslint-import-resolver-typescript';
import boundaries from 'eslint-plugin-boundaries';
import fs from 'node:fs';
import path from 'node:path';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { BoundariesBlockOptions } from './types/boundaries-block-options.type.ts';

import { CONFIG_FILES } from './config-files.ts';

/** File the resolver probe pretends to import from. It never has to exist. */
const PROBE_FILE = '__dabay6-resolver-probe__.ts';

/** Whether `target` is a file on disk. A folder is not, and neither is a path with nothing at it. */
const isFile = (target: string) => {
  return fs.statSync(target, { throwIfNoEntry: false })?.isFile() === true;
};

/**
 * Work out which tsconfig the boundaries resolver follows: `tsconfigPath` when
 * one is given (a relative path resolves under `rootDir`), else the first of
 * {@link CONFIG_FILES} present at `rootDir`, else none. A missing default is not
 * an error: without a tsconfig the resolver still resolves everything except
 * `paths` aliases.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param rootDir - The project root the default files and a relative path sit under.
 * @param tsconfigPath - The file the user named, if any.
 * @returns The tsconfig's path, or `undefined` when there is none.
 * @throws {Error} When `tsconfigPath` was given and is not a file on disk. The
 * resolver drops such a path without a message, which would quietly lose the
 * project's `paths` aliases.
 */
const findTsconfig = (factory: string, rootDir: string, tsconfigPath?: string) => {
  if (tsconfigPath == null) {
    return CONFIG_FILES.map((name) => {
      return path.join(rootDir, name);
    }).find((candidate) => {
      return isFile(candidate);
    });
  }

  const named = path.isAbsolute(tsconfigPath) ? tsconfigPath : path.join(rootDir, tsconfigPath);

  if (!isFile(named)) {
    throw new Error(
      `${factory}: \`tsconfigPath\` points at "${named}", which is not a file. ` +
        'It must name one tsconfig or jsconfig file, not a folder or a glob pattern.'
    );
  }

  return named;
};

/**
 * Ask the TypeScript resolver itself which tsconfig it will follow for the
 * options the block is about to write, and refuse any answer but `project`.
 * The resolver reads a path with glob characters in it (`(`, `[`, `*`, `?`) as
 * a pattern. From a working directory inside such a folder the pattern matches
 * nothing, so the resolver drops the file without a message and follows the
 * working directory's default tsconfig, or none. {@link assertResolverLoads}
 * cannot see that: a relative lookup works without a tsconfig.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param project - The tsconfig the resolver is about to be given.
 * @param options - The resolver options the block is about to write.
 * @throws {Error} When the resolver would follow another tsconfig, or none.
 */
const assertResolverKeeps = (factory: string, project: string, options: TypeScriptResolverOptions) => {
  const { tsconfig } = normalizeOptions(options);
  const followed = typeof tsconfig === 'object' ? tsconfig.configFile : undefined;

  if (followed == null || path.relative(followed, project) !== '') {
    throw new Error(
      `${factory}: the TypeScript resolver would not follow "${project}" when ESLint runs from "${process.cwd()}". ` +
        'It reads characters such as "(", "[", "*" and "?" in a path as a glob pattern, ' +
        'and from there the pattern does not match this one file. ' +
        'Rename the folder that has them, or run ESLint from outside it.'
    );
  }
};

/**
 * Ask the TypeScript resolver itself whether it can load `project`, by resolving
 * that file by its own name from its own folder with the options the block is
 * about to write. With a tsconfig it cannot load, the resolver resolves nothing
 * at all, relative imports included, and says nothing — so lint would pass on
 * every forbidden import.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param project - The tsconfig the resolver is about to be given.
 * @param options - The resolver options the block is about to write.
 * @throws {Error} When the resolver throws or does not find the file.
 */
const assertResolverLoads = (factory: string, project: string, options: TypeScriptResolverOptions) => {
  const importer = path.join(path.dirname(project), PROBE_FILE);
  let found = false;
  let reason = '';

  try {
    found = resolveWithTypescript(`./${path.basename(project)}`, importer, options).found;
  } catch (error) {
    reason = error instanceof Error ? ` (${error.message})` : '';
  }

  if (!found) {
    throw new Error(
      `${factory}: the TypeScript resolver could not load "${project}"${reason}. ` +
        'Fix that file, or name another with `tsconfigPath`.'
    );
  }
};

/**
 * Assemble the single `eslint-plugin-boundaries` flat-config block shared by
 * {@link withArchitecture}, {@link withModularity} and {@link withWorkspace}:
 * registers the plugin, emits the `boundaries/*` settings, and wires the modern
 * `boundaries/dependencies` rule (default-disallow). The legacy
 * `element-types`/`no-private` rules, array selectors, and `${...}` templates
 * are deliberately avoided — they emit deprecation warnings on every lint run in
 * eslint-plugin-boundaries v6.
 *
 * The block always sets `import/resolver` to the TypeScript resolver, because
 * the plugin reads no other setting and its fallback resolver knows no aliases
 * and no TypeScript extensions. The resolver follows the tsconfig that
 * `tsconfigPath` names, or the default one at `rootDir` when there is one.
 *
 * @param options - Block name, calling factory, root dir, ignore patterns, pre-built elements/rules, and the tsconfig.
 * @returns A typescript-eslint flat-config array containing one block.
 * @throws {Error} When `tsconfigPath` names no file, or the resolver would not follow the tsconfig or cannot load it.
 */
export const boundariesBlock = ({
  elements,
  factory,
  ignore,
  name,
  rootDir,
  rules,
  tsconfigPath,
}: BoundariesBlockOptions): ConfigArray => {
  const project = findTsconfig(factory, rootDir, tsconfigPath);
  const typescript = project == null ? { alwaysTryTypes: true } : { alwaysTryTypes: true, project };

  if (project != null) {
    assertResolverKeeps(factory, project, typescript);
    assertResolverLoads(factory, project, typescript);
  }

  // tseslint.config() is deprecated in favour of ESLint core's defineConfig(), but
  // defineConfig() uses @eslint/core types that are incompatible with @typescript-eslint/utils
  // FlatConfig types in this pinned dependency set. The runtime behavior is identical.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    name,
    plugins: { boundaries: boundaries as unknown as ESLint.Plugin },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', rules }],
    },
    settings: {
      'boundaries/elements': elements,
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootDir,
      'import/resolver': { typescript },
    },
  });
};
