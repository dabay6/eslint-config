import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { withTypescript } from '@/typescript.ts';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'ts-jsonc');

describe('tsconfig.json is read as JSONC', () => {
  // The mutation this catches: parsing tsconfig.json with JSON.parse instead of a JSONC
  // parser. tsconfig.json is JSONC by specification -- TypeScript's own loader accepts
  // comments and trailing commas -- and real tsconfigs use them. Against the strict-JSON
  // version this throws while the flat config is still being built, so it is not a wrong
  // result but a hard failure, reported as "Expected double-quoted property name in JSON"
  // with a byte offset and no filename. The fixture carries a line comment, a block
  // comment and two trailing commas, each of which alone is enough to fail JSON.parse.
  it('builds a config from a tsconfig containing comments and trailing commas', () => {
    expect(() => { return withTypescript({ tsconfigRootDir: ROOT }); }).not.toThrow();
  });

  // Guards the half of the fix a comment-stripping regex would get wrong. `paths` here
  // contains a value with `//` inside a string; a non-string-aware stripper truncates it,
  // so the alias survives but its target is corrupted -- a silent wrong answer rather than
  // a crash, which is why it needs its own assertion.
  it('keeps the aliases intact, including one whose value contains a double slash', () => {
    const configs = withTypescript({ tsconfigRootDir: ROOT });
    // The aliases become perfectionist `internalPattern` entries. Read them off the config
    // directly -- the array holds plugin objects with circular references, so it cannot be
    // serialized wholesale.
    const patterns = configs
      .flatMap((cfg): unknown[] => {
        const sortImports = (cfg as { rules?: Record<string, unknown> }).rules?.[
          'perfectionist/sort-imports'
        ];

        return Array.isArray(sortImports) ? (sortImports as unknown[]) : [];
      })
      .flatMap((entry: unknown): string[] => {
        const internal = (entry as { internalPattern?: unknown }).internalPattern;

        return Array.isArray(internal) ? (internal as string[]) : [];
      });

    expect(patterns).toContain('^lib/.+');
    expect(patterns).toContain('^docs/.+');
  });
});
