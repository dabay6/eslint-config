import type { ImportTarget } from './import-target.type.ts';

/** Minimal shape of a package.json file (only the fields we read). */
export type PackageJsonShape = {
  imports?: Record<string, ImportTarget>;
};
