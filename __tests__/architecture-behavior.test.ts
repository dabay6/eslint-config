import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withArchitecture } from '@/architecture.ts';
import { withTypescript } from '@/typescript.ts';

import { lintBoundaries } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/arch-app', import.meta.url));

const boundaryErrors = async (relPath: string) => {
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: ROOT }),
    ...withArchitecture({ rootDir: ROOT }),
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(ROOT, overrideConfig, relPath);
};

describe('withArchitecture behavior', () => {
  test('allows valid directions', async () => {
    expect(await boundaryErrors('src/hooks/use-count.ts')).toEqual([]);
    expect(await boundaryErrors('src/components/card/parts/body.tsx')).toEqual([]);
    expect(await boundaryErrors('src/app/main.tsx')).toEqual([]);
  });

  test('disallows store -> hooks (cycle direction)', async () => {
    expect((await boundaryErrors('src/store/bad.store.ts')).length).toBeGreaterThan(0);
  });

  test('disallows app -> component-internal (encapsulation)', async () => {
    expect((await boundaryErrors('src/app/bad-internal.tsx')).length).toBeGreaterThan(0);
  });

  test('disallows feature -> another feature (isolation)', async () => {
    expect((await boundaryErrors('src/features/calendar/calendar.tsx')).length).toBeGreaterThan(0);
  });
});
