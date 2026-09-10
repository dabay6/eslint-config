/**
 * True when `filename` is a TypeScript ambient declaration file — `.d.ts` and
 * its ESM/CJS siblings `.d.mts` / `.d.cts`.
 *
 * Several rules branch on "is this ambient?", and they used to test `.d.ts`
 * alone. That silently excluded `.d.mts`, so an ESM declaration file was treated
 * as ordinary source: exempt rules fired on it, and the one rule that targets
 * declaration files skipped it. A project whose `rootDir` forbids a plain
 * `.type.ts` — which is why `.type.d.mts` shims exist at all — could not satisfy
 * the resulting reports at any price.
 *
 * Shared rather than repeated per rule so the set cannot drift again.
 */
export const isDeclarationFile = (filename: string): boolean => {
  return filename.endsWith('.d.ts') || filename.endsWith('.d.mts') || filename.endsWith('.d.cts');
};
