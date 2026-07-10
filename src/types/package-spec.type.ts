/**
 * One package's rule in a workspace graph: either a bare allow-list (the element
 * matches the default source path `${packagesRoot}/${name}/**`), or an object that
 * overrides the source-path glob(s) — e.g. an app under `clients/apps/*`.
 */
export type PackageSpec = string[] | { canImport: string[]; path?: string[] | string };
