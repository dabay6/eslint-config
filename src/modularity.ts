import type { ConfigArray } from 'typescript-eslint';

import type { WithModularityOptions } from './types/with-modularity-options.type.ts';

import { boundariesBlock } from './boundaries-block.ts';

/** Template selector matching a `module-internal` element in the same top-level folder as the source file. */
const OWN_MODULE = '{{ from.captured.name }}';

/**
 * Enforce public-API folder encapsulation for a plain-TS project, wrapping
 * eslint-plugin-boundaries. Every top-level `src` folder is a module whose public
 * root is importable while its sub-folders stay private; `src/types` is a
 * self-contained shared-type island (imports only itself, importable by all) and
 * `src/typings` holds ambient globals importable by no one. Spread after a preset:
 *
 *   export default [...withTypescript({ tsconfigRootDir: import.meta.dirname }),
 *                   ...withModularity({ rootDir: import.meta.dirname })];
 *
 * Imports are resolved with the TypeScript resolver, so aliased imports and
 * imports written without an extension are checked like any other. Imports of
 * files outside `rootDir` are not checked.
 *
 * @param options - Root dir, optional src root, ignore patterns, and the tsconfig the resolver follows.
 * @returns A typescript-eslint flat-config array.
 * @throws {Error} When `rootDir` is not a folder, `tsconfigPath` names no file, or the resolver cannot load the
 * tsconfig.
 */
export const withModularity = ({
  ignore = [],
  rootDir,
  src = 'src',
  tsconfigPath,
}: WithModularityOptions): ConfigArray => {
  // Element order matters: types/typings must precede the generic module patterns
  // so src/types and src/typings are not classified as generic modules (first match wins).
  const elements = [
    { mode: 'file', pattern: [`${src}/typings/**`], type: 'typings' },
    { mode: 'file', pattern: [`${src}/types/*`], type: 'types' },
    { capture: ['folder'], mode: 'file', pattern: [`${src}/types/(*)/**`], type: 'types-internal' },
    { capture: ['name'], mode: 'file', pattern: [`${src}/(*)/*`], type: 'module' },
    { capture: ['name', 'folder'], mode: 'file', pattern: [`${src}/(*)/(*)/**`], type: 'module-internal' },
  ];

  const rules = [
    { allow: [{ to: { type: 'types' } }, { to: { type: 'types-internal' } }], from: [{ type: 'types' }] },
    { allow: [{ to: { type: 'types' } }, { to: { type: 'types-internal' } }], from: [{ type: 'types-internal' }] },
    { allow: [{ to: { type: 'module' } }, { to: { type: 'types' } }], from: [{ type: 'typings' }] },
    {
      allow: [
        { to: { type: 'module' } },
        { to: { type: 'types' } },
        { to: { captured: { name: OWN_MODULE }, type: 'module-internal' } },
      ],
      from: [{ type: 'module' }],
    },
    {
      allow: [
        { to: { type: 'module' } },
        { to: { type: 'types' } },
        { to: { captured: { name: OWN_MODULE }, type: 'module-internal' } },
      ],
      from: [{ type: 'module-internal' }],
    },
  ];

  return boundariesBlock({
    elements,
    factory: 'withModularity',
    ignore,
    insideRootOnly: true,
    name: 'dabay6/modularity',
    rootDir,
    rules,
    tsconfigPath,
  });
};
