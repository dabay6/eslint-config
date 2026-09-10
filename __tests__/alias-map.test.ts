import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test, vi } from 'vitest';

import { resolveAliasMap } from '@/alias-map.ts';

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

/** Absolute path inside a fixture project, normalized to posix separators. */
const at = (...segments: string[]) => {
  return path.join(FIXTURES, ...segments).split(path.sep).join('/');
};

describe('resolveAliasMap', () => {
  test('resolves tsconfig paths to absolute targets against baseUrl', () => {
    const map = resolveAliasMap(at('alias-ts'));

    expect(map.aliases['@feat/*']).toEqual([at('alias-ts', 'src/features/*')]);
    expect(map.aliases['@app']).toEqual([at('alias-ts', 'src/app/index.ts')]);
    expect(map.hasAliases).toBe(true);
  });

  test('resolves paths relative to a non-root baseUrl', () => {
    const map = resolveAliasMap(at('alias-baseurl-src'));

    expect(map.aliases['@lib/*']).toEqual([at('alias-baseurl-src', 'src/lib/*')]);
    expect(map.baseUrl).toBe(at('alias-baseurl-src', 'src'));
  });

  test('resolves package.json "imports" subpath aliases', () => {
    const map = resolveAliasMap(at('alias-ts'));

    expect(map.aliases['#src/*']).toEqual([at('alias-ts', 'src/*')]);
  });

  test('resolves a conditional "imports" entry via its default condition', () => {
    const map = resolveAliasMap(at('alias-ts'));

    expect(map.aliases['#cond/*']).toEqual([at('alias-ts', 'src/cond/*')]);
  });

  test('falls back to jsconfig.json when there is no tsconfig.json', () => {
    const map = resolveAliasMap(at('alias-js'));

    expect(map.aliases['@lib/*']).toEqual([at('alias-js', 'src/lib/*')]);
    expect(map.hasAliases).toBe(true);
  });

  test('reports no aliases for a project with no alias mechanism', () => {
    const map = resolveAliasMap(at('alias-none'));

    expect(map.aliases).toEqual({});
    expect(map.hasAliases).toBe(false);
  });

  test('does not throw when the directory has no config files at all', () => {
    const map = resolveAliasMap(at('does-not-exist'));

    expect(map.hasAliases).toBe(false);
    expect(map.rootDir).toBe(at('does-not-exist'));
  });

  test('parses a tsconfig containing comments and trailing commas', () => {
    const map = resolveAliasMap(at('alias-jsonc'));

    expect(map.aliases['@feat/*']).toEqual([at('alias-jsonc', 'src/features/*')]);
    expect(map.hasAliases).toBe(true);
  });

  test('inherits paths through an extends chain', () => {
    const map = resolveAliasMap(at('alias-extends'));

    expect(map.aliases['@shared/*']).toEqual([at('alias-extends', 'src/shared/*')]);
  });

  test('resolves inherited paths against the config that declares them, not the project root', () => {
    // config/tsconfig.base.json declares `@core/*: ['../src/core/*']` with no
    // baseUrl, so the targets are relative to config/, not to the project root.
    const map = resolveAliasMap(at('alias-extends-nested'));

    expect(map.aliases['@core/*']).toEqual([at('alias-extends-nested', 'src/core/*')]);
  });

  test('warns and yields no aliases for a malformed config instead of throwing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {
      return undefined;
    });

    const map = resolveAliasMap(at('alias-broken'));

    expect(map.hasAliases).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0].join(' ')).toContain('alias-broken');
    warn.mockRestore();
  });

  test('does not warn when the project simply has no config file', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {
      return undefined;
    });

    resolveAliasMap(at('alias-none'));

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
