import path from 'node:path';

import { isMisreadAsProject } from './boundaries-block.ts';

/**
 * The `project` a preset gives the TypeScript import resolver: the
 * `tsconfig.json` in `tsconfigRootDir`. A path the resolver could misread as a
 * pattern ({@link isMisreadAsProject}) is given relative to the working
 * directory, which names no folder when that is the project's own or below it.
 *
 * It is never `tsconfig.configFile`, which the boundary factories use for such
 * paths: ESLint would merge that with a `project` in a consumer's own resolver
 * block, and the resolver throws on every file when it gets both.
 *
 * @param tsconfigRootDir - The folder holding the project's `tsconfig.json`.
 * @returns The relative path when only it is safe to give, else the path as it is.
 */
export const resolverProject = (tsconfigRootDir: string) => {
  const project = path.join(tsconfigRootDir, 'tsconfig.json');

  if (!isMisreadAsProject(project)) {
    return project;
  }

  const relative = path.relative(process.cwd(), project);

  return isMisreadAsProject(relative) ? project : relative;
};
