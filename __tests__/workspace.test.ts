import path from 'node:path';
import { describe, expect, test } from 'vitest';

import { withWorkspace } from '@/workspace.ts';

type BoundaryElement = { mode: string; pattern: string[]; type: string };
type DependenciesRule = [string, { rules: unknown[] }];
type ImportResolverSettings = { typescript: { project: string } };
type NoRestrictedImportsOption = [string, { patterns: Array<{ group: string[] }> }];

const ROOT = process.cwd();
const base = { rootDir: ROOT, scope: '@ent' };

/** The dabay6/workspace block's boundaries elements + dependency rules. */
const boundaries = (cfg: ReturnType<typeof withWorkspace>) => {
  const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
  const deps = (block.rules!['boundaries/dependencies'] as DependenciesRule)[1].rules;

  return {
    deps,
    elements: block.settings!['boundaries/elements'] as BoundaryElement[],
  };
};

describe('withWorkspace generator', () => {
  test('string[] spec → element with default ${packagesRoot}/${name}/** pattern + allow rule', () => {
    const { deps, elements } = boundaries(
      withWorkspace({ ...base, graph: { core: ['types'], types: [] } })
    );

    expect(elements).toContainEqual({ mode: 'folder', pattern: ['packages/core/**'], type: 'core' });
    expect(elements).toContainEqual({ mode: 'folder', pattern: ['packages/types/**'], type: 'types' });
    expect(deps).toContainEqual({ allow: [{ to: { type: 'types' } }], from: [{ type: 'core' }] });
    expect(deps).toContainEqual({ allow: [], from: [{ type: 'types' }] });
  });

  test('packagesRoot changes the default pattern base', () => {
    const { elements } = boundaries(
      withWorkspace({ ...base, graph: { core: [] }, packagesRoot: 'clients/packages' })
    );

    expect(elements).toContainEqual({ mode: 'folder', pattern: ['clients/packages/core/**'], type: 'core' });
  });

  test('object spec path override is used verbatim (string or array)', () => {
    const { elements } = boundaries(
      withWorkspace({ ...base, graph: { app: { canImport: ['core'], path: 'clients/apps/*' }, core: [] } })
    );

    expect(elements).toContainEqual({ mode: 'folder', pattern: ['clients/apps/*'], type: 'app' });
  });

  test('crossCutting appended to non-cross-cutting packages, deduped, not self-added', () => {
    const { deps } = boundaries(
      withWorkspace({
        ...base,
        crossCutting: ['test-utils'],
        graph: { core: ['types'], 'test-utils': ['core'], types: [] },
      })
    );

    expect(deps).toContainEqual({
      allow: [{ to: { type: 'types' } }, { to: { type: 'test-utils' } }],
      from: [{ type: 'core' }],
    });
    expect(deps).toContainEqual({ allow: [{ to: { type: 'test-utils' } }], from: [{ type: 'types' }] });
    expect(deps).toContainEqual({ allow: [{ to: { type: 'core' } }], from: [{ type: 'test-utils' }] });
  });

  test('sets import/resolver to <rootDir>/tsconfig.json', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const resolver = block.settings!['import/resolver'] as ImportResolverSettings;

    expect(resolver.typescript.project).toContain('tsconfig.json');
  });

  test('publicApiImports defaults on when scope is given → dabay6/workspace-imports with a group', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace-imports' })!;
    const opt = (block.rules!['no-restricted-imports'] as NoRestrictedImportsOption)[1];

    expect(opt.patterns[0].group).toEqual(['@ent/*/*', '@ent/*/**']);
  });

  test('no scope → no companion block (publicApiImports defaults off)', () => {
    const cfg = withWorkspace({ graph: { core: [] }, rootDir: ROOT });

    expect(cfg.some((c) => { return c.name === 'dabay6/workspace-imports' })).toBe(false);
  });

  test('publicApiImports:true without scope throws', () => {
    expect(() => {
      return withWorkspace({ graph: { core: [] }, publicApiImports: true, rootDir: ROOT });
    }).toThrow(/withWorkspace/);
  });

  test('throws on a canImport target not present in graph', () => {
    expect(() => { return withWorkspace({ ...base, graph: { core: ['nope'] } }) }).toThrow(/withWorkspace/);
  });

  test('throws on a crossCutting target not present in graph', () => {
    expect(() => {
      return withWorkspace({ crossCutting: ['nope'], graph: { core: [] }, rootDir: process.cwd(), scope: '@ent' });
    }).toThrow(/withWorkspace/);
  });

  test('throws when a package lists itself in canImport', () => {
    expect(() => {
      return withWorkspace({ graph: { core: ['core'] }, rootDir: process.cwd(), scope: '@ent' });
    }).toThrow(/withWorkspace/);
  });

  test('tsconfigPath omitted → resolver project is <rootDir>/tsconfig.json', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as ImportResolverSettings).typescript.project;

    expect(project).toBe(path.join(ROOT, 'tsconfig.json'));
  });

  test('relative tsconfigPath resolves under rootDir', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: 'tsconfig.dist.json' });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as ImportResolverSettings).typescript.project;

    expect(project).toBe(path.join(ROOT, 'tsconfig.dist.json'));
  });

  test('absolute tsconfigPath is used verbatim', () => {
    const abs = path.resolve(ROOT, '__tests__', 'fixtures', 'workspace', 'tsconfig.json');
    const cfg = withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: abs });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace' })!;
    const project = (block.settings!['import/resolver'] as ImportResolverSettings).typescript.project;

    expect(project).toBe(abs);
  });

  test('a tsconfigPath that names no file throws an error that starts with the factory name', () => {
    expect(() => {
      return withWorkspace({ ...base, graph: { core: [] }, tsconfigPath: 'tsconfig.missing.json' });
    }).toThrow(/^withWorkspace: .*tsconfig\.missing\.json/);
  });

  test('publicApiImports block globs cover both TS and JS files', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'dabay6/workspace-imports' })!;

    expect(block.files).toContain('**/*.ts');
    expect(block.files).toContain('**/*.js');
    expect(block.files).toContain('**/*.mjs');
  });
});
