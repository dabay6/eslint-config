import { builtinModules } from 'node:module';

/** Bun's own modules, which `import-x/no-unresolved` reports when the linter runs on Node. */
export const BUN_MODULES = ['bun', 'bun:ffi', 'bun:jsc', 'bun:sqlite', 'bun:test'];

/** Names Bun lists among its built-in modules that Node doesn't have: its own, and two packages it carries. */
const NOT_IN_NODE = new Set([...BUN_MODULES, 'undici', 'ws']);

/** Node's modules that exist only with the `node:` prefix, which Node 22 leaves out of `builtinModules`. */
const PREFIX_ONLY_MODULES = ['node:sea', 'node:sqlite', 'node:test', 'node:test/reporters'];

/** Every name of Node's built-in modules that the running program lists, with and without the `node:` prefix. */
const nodeModules = (): string[] => {
  const names = builtinModules.filter((name) => {
    return !NOT_IN_NODE.has(name) && !name.startsWith('node:');
  });

  return [
    ...names,
    ...names.map((name) => {
      return `node:${name}`;
    }),
    ...PREFIX_ONLY_MODULES,
  ];
};

/**
 * The module names `import-x/core-modules` has to list so `import-x/no-unresolved` accepts them.
 *
 * On Node the import resolvers ask Node itself, so only Bun's modules can need listing. On Bun the
 * TypeScript resolver goes by a fixed list that lacks some of Node's modules, such as `node:sqlite`.
 *
 * @param bun - Whether the project uses Bun's own modules.
 * @param onBun - Whether the linter runs on Bun.
 * @returns The names to list, none when the resolvers already accept everything they should.
 */
export const listedModules = (bun: boolean, onBun = process.versions.bun != null): string[] => {
  return [...(onBun ? nodeModules() : []), ...(bun ? BUN_MODULES : [])];
};
