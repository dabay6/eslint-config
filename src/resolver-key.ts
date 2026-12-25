import { createRequire } from 'node:module';
import path from 'node:path';

/** The package that resolves imports for the import and boundaries rules. */
const RESOLVER_PACKAGE = 'eslint-import-resolver-typescript';

/** Loads and finds packages from this one. */
const require = createRequire(import.meta.url);

/** The file inside `eslint-plugin-import-x` that stands for where that plugin loads resolvers from. */
export const IMPORT_X_LOADER = require.resolve('eslint-plugin-import-x');

/** The file `eslint-plugin-boundaries` loads resolvers from, which belongs to a package of its own. */
export const BOUNDARIES_LOADER = createRequire(require.resolve('eslint-plugin-boundaries')).resolve(
  'eslint-module-utils/resolve'
);

/** Whether code in `file` can load the resolver by its package name. */
const canLoadByName = (file: string) => {
  try {
    createRequire(file).resolve(RESOLVER_PACKAGE);

    return true;
  } catch {
    return false;
  }
};

/**
 * The key a resolver setting names the TypeScript import resolver by.
 *
 * The plugins look `typescript` up from the linted file and from their own
 * folder, never from this package. A package manager can put the resolver where
 * neither finds it, inside this package, and the plugins then load the
 * `typescript` compiler in its place and fail on every import. Only there is the
 * key the resolver's own path. Everywhere else it stays `typescript`, so ESLint
 * merges a consumer's own `typescript` block with this one.
 *
 * @param projectDir - The folder the linted project is in.
 * @param loader - The file the plugin loads resolvers from.
 * @returns `typescript` when the plugin finds the resolver by that name, else the resolver's path.
 */
export const resolverKey = (projectDir: string, loader: string) => {
  const byName = canLoadByName(path.join(projectDir, 'eslint.config.mjs')) || canLoadByName(loader);

  return byName ? 'typescript' : require.resolve(RESOLVER_PACKAGE);
};
