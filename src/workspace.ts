import path from 'node:path';
import tseslint, { type ConfigArray } from 'typescript-eslint';

import type { PackageSpec } from './types/package-spec.type.ts';
import type { WithWorkspaceOptions } from './types/with-workspace-options.type.ts';

import { boundariesBlock } from './boundaries-block.ts';

/** File globs the workspace-imports companion block applies `no-restricted-imports` to (JS + TS). */
const IMPORT_RULE_FILES = [
  '**/*.ts',
  '**/*.tsx',
  '**/*.cts',
  '**/*.mts',
  '**/*.js',
  '**/*.jsx',
  '**/*.cjs',
  '**/*.mjs',
];

/** Normalize a {@link PackageSpec} to its object form. */
const normalize = (spec: PackageSpec): Exclude<PackageSpec, string[]> => {
  return Array.isArray(spec) ? { canImport: spec } : spec;
};

/** Validate that every `crossCutting` entry names an actual package in the graph. */
const assertCrossCuttingKnown = (crossCutting: string[], names: Set<string>): void => {
  for (const target of crossCutting) {
    if (!names.has(target)) {
      throw new Error(`withWorkspace: crossCutting entry "${target}" is not a package in \`graph\`.`);
    }
  }
};

/** Validate a package's `canImport` targets are known graph packages, and that it doesn't list itself. */
const assertCanImportValid = (name: string, canImport: string[], names: Set<string>): void => {
  for (const target of canImport) {
    if (!names.has(target)) {
      throw new Error(`withWorkspace: package "${name}" allows "${target}", which is not a package in \`graph\`.`);
    }

    if (target === name) {
      throw new Error(
        `withWorkspace: package "${name}" lists itself in \`canImport\`; intra-package imports are always allowed.`
      );
    }
  }
};

/**
 * Resolve a package's boundaries element pattern: its `path` override normalized
 * to an array, or the default `${packagesRoot}/${name}/**`.
 */
const resolveElementPattern = (name: string, packagesRoot: string, pathOverride?: string[] | string): string[] => {
  if (pathOverride == null) {
    return [`${packagesRoot}/${name}/**`];
  }

  return Array.isArray(pathOverride) ? pathOverride : [pathOverride];
};

/**
 * Resolve the deduplicated import targets a package's boundaries rule should allow:
 * its own `canImport` list, plus every cross-cutting package — unless the package
 * itself is cross-cutting, in which case only its `canImport` list applies.
 */
const resolveAllowList = (name: string, canImport: string[], crossCutting: string[]): string[] => {
  const allowNames = crossCutting.includes(name) ? canImport : [...canImport, ...crossCutting];

  return [...new Set(allowNames)];
};

/** Compile a workspace graph into boundaries `elements` (by source path) + dependency `rules`. */
const buildGraph = (graph: Record<string, PackageSpec>, packagesRoot: string, crossCutting: string[]) => {
  const names = new Set(Object.keys(graph));

  assertCrossCuttingKnown(crossCutting, names);

  const elements: unknown[] = [];
  const rules: unknown[] = [];

  for (const [name, spec] of Object.entries(graph)) {
    const { canImport, path: pathOverride } = normalize(spec);

    assertCanImportValid(name, canImport, names);

    elements.push({ mode: 'folder', pattern: resolveElementPattern(name, packagesRoot, pathOverride), type: name });

    rules.push({
      allow: resolveAllowList(name, canImport, crossCutting).map((type) => {
        return { to: { type } };
      }),
      from: [{ type: name }],
    });
  }

  return { elements, rules };
};

/** The opt-in `no-restricted-imports` companion block forbidding deep workspace-package imports. */
const publicApiImportsBlock = (scope: string) => {
  // tseslint.config() is deprecated in favour of defineConfig(); runtime identical (see boundaries-block.ts).
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return tseslint.config({
    files: IMPORT_RULE_FILES,
    name: 'dabay6/workspace-imports',
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [`${scope}/*/*`, `${scope}/*/**`],
              message: `Import a workspace package by its public entry (\`${scope}/<pkg>\`), not a deep internal path.`,
            },
          ],
        },
      ],
    },
  });
};

/**
 * Enforce a one-way cross-package dependency graph for a monorepo, wrapping
 * eslint-plugin-boundaries. Packages are matched by their source directory
 * (`${packagesRoot}/${name}/**`, or a per-package `path`); a cross-package import
 * is governed once it resolves into the matched package (see the resolver note at
 * https://dabay6.github.io/eslint-config/guide/workspace). Spread after a preset:
 *
 *   export default [...withReact({ tsconfigRootDir: import.meta.dirname }),
 *                   ...withWorkspace({ rootDir: import.meta.dirname, scope: '@ent', graph: {…} })];
 *
 * @param options - Root dir, packages root, graph, optional cross-cutting layer(s), scope, public-API toggle, ignores.
 * @returns A typescript-eslint flat-config array.
 */
export const withWorkspace = ({
  crossCutting = [],
  graph,
  ignore = [],
  packagesRoot = 'packages',
  publicApiImports,
  rootDir,
  scope,
  tsconfigPath,
}: WithWorkspaceOptions): ConfigArray => {
  const emitPublicApi = publicApiImports ?? Boolean(scope);

  if (emitPublicApi && scope == null) {
    throw new Error('withWorkspace: `publicApiImports` requires `scope` to be set.');
  }

  const resolverProject =
    tsconfigPath == null
      ? path.join(rootDir, 'tsconfig.json')
      : path.isAbsolute(tsconfigPath)
        ? tsconfigPath
        : path.join(rootDir, tsconfigPath);

  const { elements, rules } = buildGraph(graph, packagesRoot, crossCutting);
  const blocks = boundariesBlock({ elements, ignore, name: 'dabay6/workspace', resolverProject, rootDir, rules });

  if (emitPublicApi && scope != null) {
    return [...blocks, ...publicApiImportsBlock(scope)];
  }

  return blocks;
};
