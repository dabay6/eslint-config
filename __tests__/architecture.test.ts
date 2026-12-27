import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { DABAY6_ARCHITECTURE_LAYERS, withArchitecture } from '@/architecture.ts';

import { resolverProjectOf } from './test-utils.ts';

type Element = { capture?: string[]; mode?: string; pattern: string[]; type: string };
type Rule = { allow: Array<{ to: Selector }>; from: Selector[] };
type Selector = { captured?: Record<string, string>; type: string };

/** A folder that exists and has no tsconfig in it. */
const ROOT = import.meta.dirname;

const elementsOf = (cfg: ReturnType<typeof withArchitecture>) => {
  const block = cfg.find((c) => { return c.name === 'dabay6/architecture' })!;

  return block.settings!['boundaries/elements'] as Element[];
};

const rulesOf = (cfg: ReturnType<typeof withArchitecture>) => {
  const block = cfg.find((c) => { return c.name === 'dabay6/architecture' })!;
  const dependencies = block.rules!['boundaries/dependencies'] as ['error', { rules: Rule[] }];

  return dependencies[1].rules;
};

describe('withArchitecture generator', () => {
  test('prefixes layer paths with src, sets file mode, and captures folder name', () => {
    const cfg = withArchitecture({ layers: { feature: { path: 'features/(*)/*' } }, rootDir: ROOT });
    const feature = elementsOf(cfg).find((e) => { return e.type === 'feature' })!;

    expect(feature.pattern).toEqual(['src/features/(*)/*']);
    expect(feature.mode).toBe('file');
    expect(feature.capture).toEqual(['name']);
  });

  test('canImport becomes { to: { type } } allow entries', () => {
    const cfg = withArchitecture({
      layers: { hooks: { canImport: ['store', 'global'], path: 'hooks/**' } },
      rootDir: ROOT,
    });
    const fromHooks = rulesOf(cfg).find((r) => { return r.from[0].type === 'hooks' })!;

    expect(fromHooks.allow).toContainEqual({ to: { type: 'store' } });
    expect(fromHooks.allow).toContainEqual({ to: { type: 'global' } });
  });

  test('encapsulated adds a <layer>-internal element and root<->internal captured rules', () => {
    const cfg = withArchitecture({
      layers: { feature: { canImport: ['global'], encapsulated: true, path: 'features/(*)/*' } },
      rootDir: ROOT,
    });
    const internal = elementsOf(cfg).find((e) => { return e.type === 'feature-internal' })!;

    expect(internal.pattern).toEqual(['src/features/(*)/(*)/**']);
    expect(internal.capture).toEqual(['feature', 'folder']);

    const fromFeature = rulesOf(cfg).find((r) => { return r.from[0].type === 'feature' })!;

    expect(fromFeature.allow).toContainEqual({
      to: { captured: { feature: '{{ from.captured.name }}' }, type: 'feature-internal' },
    });

    const fromInternal = rulesOf(cfg).find((r) => { return r.from[0].type === 'feature-internal' })!;

    expect(fromInternal.allow).toContainEqual({
      to: { captured: { name: '{{ from.captured.feature }}' }, type: 'feature' },
    });
    expect(fromInternal.allow).toContainEqual({
      to: { captured: { feature: '{{ from.captured.feature }}' }, type: 'feature-internal' },
    });
  });

  test('siblings adds a same-name captured self-allow', () => {
    const cfg = withArchitecture({
      layers: { feature: { path: 'features/(*)/*', siblings: true } },
      rootDir: ROOT,
    });
    const fromFeature = rulesOf(cfg).find((r) => { return r.from[0].type === 'feature' })!;

    expect(fromFeature.allow).toContainEqual({
      to: { captured: { name: '{{ from.captured.name }}' }, type: 'feature' },
    });
  });

  test('DABAY6_ARCHITECTURE_LAYERS covers the standard React layers', () => {
    expect(Object.keys(DABAY6_ARCHITECTURE_LAYERS).sort()).toEqual(
      ['app', 'component', 'context', 'feature', 'global', 'hooks', 'store'].sort()
    );
  });

  test('defaults layers to DABAY6_ARCHITECTURE_LAYERS', () => {
    const cfg = withArchitecture({ rootDir: ROOT });

    expect(elementsOf(cfg).some((e) => { return e.type === 'feature' })).toBe(true);
  });

  test('throws when a path has more than one capture group', () => {
    expect(() => {
      return withArchitecture({ layers: { x: { path: 'x/(*)/(*)/*' } }, rootDir: ROOT });
    }).toThrow(/capture groups/);
  });

  test('throws when an encapsulated layer path does not end with /*', () => {
    expect(() => {
      return withArchitecture({ layers: { x: { encapsulated: true, path: 'x/(*)/**' } }, rootDir: ROOT });
    }).toThrow(/end with/);
  });

  test('throws when siblings/encapsulated is used without a capture group', () => {
    expect(() => {
      return withArchitecture({ layers: { x: { path: 'x/**', siblings: true } }, rootDir: ROOT });
    }).toThrow(/exactly one/);
  });
});

describe('withArchitecture tsconfigPath', () => {
  const root = fileURLToPath(new URL('./fixtures/arch-alias-references', import.meta.url));

  test('tsconfigPath reaches the block: the resolver project is the file named', () => {
    const cfg = withArchitecture({ rootDir: root, tsconfigPath: 'tsconfig.app.json' });

    expect(resolverProjectOf(cfg, 'dabay6/architecture')).toBe(path.join(root, 'tsconfig.app.json'));
  });

  test('a tsconfigPath that names no file throws an error that starts with the factory name', () => {
    expect(() => {
      return withArchitecture({ rootDir: root, tsconfigPath: 'tsconfig.missing.json' });
    }).toThrow(/^withArchitecture: .*tsconfig\.missing\.json/);
  });
});
