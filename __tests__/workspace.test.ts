import { describe, expect, test } from 'vitest';

import { withWorkspace } from '@/workspace.ts';

const ROOT = process.cwd();
const base = { rootDir: ROOT, scope: '@ent' };

/** The hsp/workspace block's boundaries elements + dependency rules. */
const boundaries = (cfg: ReturnType<typeof withWorkspace>) => {
  const block = cfg.find((c) => { return c.name === 'hsp/workspace' })!;
  const deps = (block.rules!['boundaries/dependencies'] as [string, { rules: unknown[] }])[1].rules;

  return {
    deps,
    elements: block.settings!['boundaries/elements'] as Array<{ mode: string; pattern: string[]; type: string }>,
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
    const block = cfg.find((c) => { return c.name === 'hsp/workspace' })!;
    const resolver = block.settings!['import/resolver'] as { typescript: { project: string } };

    expect(resolver.typescript.project).toContain('tsconfig.json');
  });

  test('publicApiImports defaults on when scope is given → hsp/workspace-imports with a group', () => {
    const cfg = withWorkspace({ ...base, graph: { core: [] } });
    const block = cfg.find((c) => { return c.name === 'hsp/workspace-imports' })!;
    const opt = (block.rules!['no-restricted-imports'] as [string, { patterns: Array<{ group: string[] }> }])[1];

    expect(opt.patterns[0].group).toEqual(['@ent/*/*', '@ent/*/**']);
  });

  test('no scope → no companion block (publicApiImports defaults off)', () => {
    const cfg = withWorkspace({ graph: { core: [] }, rootDir: ROOT });

    expect(cfg.some((c) => { return c.name === 'hsp/workspace-imports' })).toBe(false);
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
});
