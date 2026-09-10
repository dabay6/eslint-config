import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { boundariesBlock } from '@/boundaries-block.ts';
import { withTypescript } from '@/typescript.ts';

import { lintBoundaries } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/workspace', import.meta.url));

// SPIKE FINDING (see task-1-report.md for the full raw-output trail): element
// descriptor `pattern`s in `@boundaries/elements` (the matcher shared by every
// `eslint-plugin-boundaries` rule) ONLY match FILE PATHS (`mode: 'file' | 'folder'
// | 'full'`) — never the raw import specifier string. A literal `pattern: '@fix/ui'`
// never matches the resolved file `packages/ui/index.ts`, so both `from` and `to`
// stay `isUnknown: true` and no rule ever fires, under EITHER rule name. Elements
// are keyed by each workspace package's source directory instead (the directory
// name mirrors the scope suffix by monorepo convention — `packages/ui` <-> `@fix/ui`
// — which is what actually identifies "the ui package" to the matcher). The import
// specifier itself only needs to resolve so eslint-plugin-boundaries can compute
// `to`'s file path via `eslint-module-utils/resolve`, which reads the legacy
// `import/resolver` setting (NOT `import-x/resolver`, which only wires up
// `eslint-plugin-import-x`'s own rules). Task 3 must reuse this exact resolver
// setting and this file-path-per-package element shape.
const elements = [
  { mode: 'folder', pattern: 'packages/ui/**', type: 'ui' },
  { mode: 'folder', pattern: 'packages/core/**', type: 'core' },
  { mode: 'folder', pattern: 'packages/types/**', type: 'types' },
  { mode: 'folder', pattern: 'packages/test-utils/**', type: 'test-utils' },
];
const rules = [
  { allow: [{ to: { type: 'core' } }, { to: { type: 'types' } }], from: [{ type: 'ui' }] },
  { allow: [{ to: { type: 'types' } }], from: [{ type: 'core' }] },
  { allow: [], from: [{ type: 'types' }] },
];

const boundaryErrors = async (relPath: string) => {
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: ROOT }),
    ...boundariesBlock({ elements, ignore: [], name: 'dabay6/workspace-test', rootDir: ROOT, rules }),
    {
      name: 'dabay6/workspace-test-resolver',
      settings: {
        'import/resolver': {
          typescript: {
            alwaysTryTypes: true,
            project: `${ROOT}/tsconfig.json`,
          },
        },
      },
    },
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(ROOT, overrideConfig, relPath);
};

describe('workspace mechanism: boundaries/dependencies + per-package elements', () => {
  test('flags the forbidden cross-package import (core -> ui)', async () => {
    expect((await boundaryErrors('packages/core/bad.ts')).length).toBeGreaterThan(0);
  });

  test('allows the permitted cross-package import (core -> types)', async () => {
    expect(await boundaryErrors('packages/core/index.ts')).toEqual([]);
  });

  // `./index.ts` resolves inside the SAME `core` element, so eslint-plugin-boundaries
  // treats it as an "internal" dependency and skips rule checking by default
  // (`checkInternals` defaults to false) — the practical equivalent of the brief's
  // "unclassified intra-package" framing.
  test('allows the intra-package relative import (internal to the element)', async () => {
    expect(await boundaryErrors('packages/core/relative.ts')).toEqual([]);
  });
});
