import type { ESLint } from 'eslint';
import { resolve as resolveWithTypescript, type TypeScriptResolverOptions } from 'eslint-import-resolver-typescript';
import boundaries from 'eslint-plugin-boundaries';
import fs from 'node:fs';
import path from 'node:path';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { BoundariesBlockOptions } from './types/boundaries-block-options.type.ts';

import { CONFIG_FILES } from './config-files.ts';
import { BOUNDARIES_LOADER, resolverKey } from './resolver-key.ts';

/** File the resolver probe pretends to import from. It never has to exist. */
const PROBE_FILE = '__dabay6-resolver-probe__.ts';

/** Whether `target` is a file on disk. A folder is not, and neither is a path with nothing at it. */
const isFile = (target: string) => {
  return fs.statSync(target, { throwIfNoEntry: false })?.isFile() === true;
};

/**
 * The real path of `rootDir`, with every symlink followed and no `..` in it.
 *
 * The plugin decides what is outside the root by comparing the start of two
 * paths, and the resolver gives it real ones. A root written any other way would
 * put every file outside, and every check would go off without a message.
 * `fs.realpathSync.native` is not used: it may change the case of the path,
 * which the resolver leaves alone.
 *
 * @param factory - Name of the calling factory, which the error starts with.
 * @param rootDir - The folder to follow, as the user wrote it.
 * @returns The real path.
 * @throws {Error} When `rootDir` is not a folder on disk.
 */
const realRootDir = (factory: string, rootDir: string) => {
  if (fs.statSync(rootDir, { throwIfNoEntry: false })?.isDirectory() !== true) {
    throw new Error(
      `${factory}: \`rootDir\` is "${rootDir}", which is not a folder. ` +
        'It must be the root folder of the app, usually `import.meta.dirname`.'
    );
  }

  return fs.realpathSync(rootDir);
};

/**
 * Characters that make the TypeScript resolver read a `project` path as a glob
 * pattern: `(`, `*` and `?` alone, `[` and `{` when closed. The closing ones
 * make no pattern on their own, so they are left out.
 */
const PATTERN_CHARACTERS = ['*', '?', '(', '[', '{'];

/**
 * Whether the TypeScript resolver could misread `file` when it is given as
 * `project`: it reads a path with one of {@link PATTERN_CHARACTERS} as a glob
 * pattern, which matches nothing from a working directory inside that folder,
 * and it turns every backslash into a slash, which on Linux and macOS names
 * another place. Such a path is given as `tsconfig.configFile` instead, which
 * the resolver uses as it is.
 *
 * @param file - The tsconfig path the block is about to write.
 * @param separator - The platform's path separator; a backslash counts only where it is not one.
 * @returns `true` when the path has a character the resolver could misread.
 */
export const isMisreadAsProject = (file: string, separator: string = path.sep) => {
  return (
    PATTERN_CHARACTERS.some((character) => {
      return file.includes(character);
    }) ||
    (separator !== '\\' && file.includes('\\'))
  );
};

/**
 * The `import/resolver` options for the TypeScript resolver: the tsconfig under
 * `project`, or under `tsconfig.configFile` when the resolver could misread its
 * path as `project` ({@link isMisreadAsProject}), or no tsconfig at all.
 *
 * @param project - The tsconfig's path, or `undefined` when there is none.
 * @returns The options the block writes.
 */
const resolverOptions = (project: string | undefined): TypeScriptResolverOptions => {
  if (project == null) {
    return { alwaysTryTypes: true };
  }

  return isMisreadAsProject(project)
    ? { alwaysTryTypes: true, tsconfig: { configFile: project } }
    : { alwaysTryTypes: true, project };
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
 * `tsconfigPath` names, or the default one at `rootDir` when there is one,
 * named under `project`, or under `tsconfig.configFile` when the resolver could
 * misread its path as a pattern.
 *
 * For {@link withArchitecture} and {@link withModularity}, which set
 * `insideRootOnly`, `boundaries/flag-as-external` leaves imports of files outside
 * the root unchecked, and `boundaries/root-path` is the real path of `rootDir`.
 * For {@link withWorkspace} the first is written out as off, because ESLint
 * merges the settings of all blocks and an earlier one may have turned it on,
 * and the second is `rootDir` as given.
 *
 * @param options - Block name, calling factory, root dir and whether to check only inside it, ignore patterns,
 * pre-built elements/rules, and the tsconfig.
 * @returns A typescript-eslint flat-config array containing one block.
 * @throws {Error} When `insideRootOnly` is set and `rootDir` is not a folder, `tsconfigPath` names no file, or the
 * resolver cannot load the tsconfig.
 */
export const boundariesBlock = ({
  elements,
  factory,
  ignore,
  insideRootOnly = false,
  name,
  rootDir,
  rules,
  tsconfigPath,
}: BoundariesBlockOptions): ConfigArray => {
  const rootPath = insideRootOnly ? realRootDir(factory, rootDir) : rootDir;
  const project = findTsconfig(factory, rootDir, tsconfigPath);
  const options = resolverOptions(project);

  if (project != null) {
    assertResolverLoads(factory, project, options);
  }

  // tseslint.config() is deprecated in favor of ESLint core's defineConfig(), but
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
      'boundaries/flag-as-external': { outsideRootPath: insideRootOnly },
      'boundaries/ignore': ignore,
      'boundaries/root-path': rootPath,
      'import/resolver': { [resolverKey(rootDir, BOUNDARIES_LOADER)]: options },
    },
  });
};
