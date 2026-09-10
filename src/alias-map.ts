import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import type { AliasMap } from './types/alias-map.type.ts';
import type { CompilerOptionsSource } from './types/compiler-options-source.type.ts';
import type { ImportTarget } from './types/import-target.type.ts';
import type { PackageJsonShape } from './types/package-json-shape.type.ts';
import type { TsconfigShape } from './types/tsconfig-shape.type.ts';
import type { TypescriptConfigApi } from './types/typescript-config-api.type.ts';

/** Conditional-`imports` keys probed, in order, when a target is an object. */
const IMPORT_CONDITIONS = ['default', 'import', 'module', 'require', 'node'];

/** Config file names probed, in order, for `baseUrl`/`paths`. */
const CONFIG_FILES = ['tsconfig.json', 'jsconfig.json'];

/** Config files already warned about, so repeated config builds do not spam the console. */
const warnedFiles = new Set<string>();

/** Normalize `target` to posix separators so alias paths compare cleanly on Windows. */
const toPosix = (target: string) => {
  return target.split(path.sep).join('/');
};

/** Parse `filePath` as JSON, returning `undefined` when it is missing or malformed. */
const readJson = <TShape>(filePath: string) => {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as TShape;
  } catch {
    return undefined;
  }
};

/**
 * Load the consumer's `typescript` for config parsing, or `undefined` when it is
 * not installed. It is an optional peer: present for every `withTypescript`
 * consumer (typescript-eslint peer-depends on it) and legitimately absent in a
 * JavaScript-only project, which falls back to `JSON.parse`.
 */
const loadTypescript = () => {
  try {
    return createRequire(import.meta.url)('typescript') as TypescriptConfigApi;
  } catch {
    return undefined;
  }
};

/** Absolute posix path of the first config file present in `root`, if any. */
const findConfigFile = (root: string) => {
  return CONFIG_FILES.map((name) => {
    return path.posix.join(root, name);
  }).find((candidate) => {
    return fs.existsSync(candidate);
  });
};

/** Warn once that `configFile` could not be read, and what that costs. */
const warnUnreadable = (configFile: string) => {
  if (warnedFiles.has(configFile)) {
    return;
  }

  warnedFiles.add(configFile);
  console.warn(
    `[@dabay6/eslint-config] Could not read ${configFile}. No import aliases were discovered, ` +
      'so dabay6/prefer-relative-import is limited and dabay6/no-relative-parent-import is omitted from the ' +
      'dabay6/import-paths (base) block. withTypescript still wires it unconditionally for TypeScript files.'
  );
};

/**
 * Read `baseUrl`/`paths` via the TypeScript compiler API, which handles
 * comments, trailing commas, and `extends` chains. `pathsBasePath` is the
 * directory of the config that actually declared `paths`, which is what
 * relative targets resolve against when no `baseUrl` is set.
 */
const readViaTypescript = (typescript: TypescriptConfigApi, configFile: string, root: string) => {
  // `readConfigFile` compares the name it is given against its own normalized
  // form, so a Windows-separator path makes it throw a Debug Failure on a
  // malformed config. `configFile` is already posix; keep it that way.
  const read = typescript.readConfigFile(configFile, typescript.sys.readFile);

  if (read.error != null || read.config == null) {
    return undefined;
  }

  const { options } = typescript.parseJsonConfigFileContent(read.config, typescript.sys, root);

  return {
    baseUrl: options.baseUrl == null ? undefined : toPosix(options.baseUrl),
    paths: options.paths,
    pathsBase: options.pathsBasePath == null ? undefined : toPosix(options.pathsBasePath),
  };
};

/** Read `baseUrl`/`paths` with `JSON.parse`: no comments, no `extends`, no inherited base path. */
const readViaJson = (configFile: string, root: string) => {
  const raw = readJson<TsconfigShape>(configFile);

  if (raw == null) {
    return undefined;
  }

  const configured = raw.compilerOptions?.baseUrl;
  const baseUrl = configured == null ? undefined : toPosix(path.resolve(root, configured));

  return { baseUrl, paths: raw.compilerOptions?.paths, pathsBase: baseUrl };
};

/** Resolve the project's `baseUrl`/`paths`, preferring the TypeScript parser and warning if neither works. */
const readCompilerOptions = (root: string): CompilerOptionsSource | undefined => {
  const configFile = findConfigFile(root);

  if (configFile == null) {
    return undefined;
  }

  const typescript = loadTypescript();

  if (typescript != null) {
    try {
      const parsed = readViaTypescript(typescript, configFile, root);

      if (parsed != null) {
        return parsed;
      }
    } catch {
      // A compiler-API failure is not fatal; fall through to the JSON reader.
    }
  }

  const fallback = readViaJson(configFile, root);

  if (fallback == null) {
    warnUnreadable(configFile);
  }

  return fallback;
};

/** Pick the path from an `imports` target, preferring `default` for conditional objects. */
const resolveImportTarget = (target: ImportTarget) => {
  if (typeof target === 'string') {
    return target;
  }

  for (const condition of IMPORT_CONDITIONS) {
    const value = target[condition];

    if (typeof value === 'string') {
      return value;
    }
  }

  return undefined;
};

/**
 * Discover a project's import aliases from `tsconfig.json` (falling back to
 * `jsconfig.json`) and package.json `imports`, resolving every target to an
 * absolute posix path. Tolerant by design: a missing config yields an empty map
 * rather than throwing, so a project with no alias mechanism at all still
 * produces a usable result.
 *
 * @param rootDir - Directory holding the project's tsconfig/jsconfig and package.json.
 * @returns The discovered aliases, the absolute `baseUrl` when one is set, and the project root.
 */
export const resolveAliasMap = (rootDir: string): AliasMap => {
  const root = toPosix(path.resolve(rootDir));
  const aliases: Record<string, string[]> = {};
  const config = readCompilerOptions(root);
  // TypeScript resolves `paths` against `baseUrl` when it is set, and against the
  // directory of the config that declared them when it is not.
  const pathsBase = config?.baseUrl ?? config?.pathsBase ?? root;

  for (const [pattern, targets] of Object.entries(config?.paths ?? {})) {
    aliases[pattern] = targets.map((target) => {
      return toPosix(path.resolve(pathsBase, target));
    });
  }

  const pkg = readJson<PackageJsonShape>(path.posix.join(root, 'package.json'));

  for (const [pattern, target] of Object.entries(pkg?.imports ?? {})) {
    const resolved = resolveImportTarget(target);

    if (resolved != null) {
      aliases[pattern] = [toPosix(path.resolve(root, resolved))];
    }
  }

  return { aliases, baseUrl: config?.baseUrl, hasAliases: Object.keys(aliases).length > 0, rootDir: root };
};
