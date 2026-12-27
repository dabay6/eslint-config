import type { PackageSpec } from './package-spec.type.ts';

/** Options for {@link withWorkspace}. */
export type WithWorkspaceOptions = {
  /** Package names auto-appended to every OTHER package's allow-list (e.g. `['test-utils']`). Default `[]`. */
  crossCutting?: string[];
  /** The package dependency graph. REQUIRED — no default. Key = package name (and default source dir). */
  graph: Record<string, PackageSpec>;
  /**
   * Patterns for the paths of files to skip, relative to `rootDir`, such as `packages/legacy/**`. Not import names. A
   * matching file is skipped both when it is imported and when it does the importing. Relative patterns need a
   * `rootDir` with no symlink and no `..` in it. Default `[]`.
   */
  ignore?: string[];
  /** Where packages live, relative to `rootDir`; builds the default per-package pattern. Default `'packages'`. */
  packagesRoot?: string;
  /** Emit the deep-import companion block. Default `Boolean(scope)`. Throws if `true` without `scope`. */
  publicApiImports?: boolean;
  /** Anchors `boundaries/root-path`; `path` patterns resolve under it. */
  rootDir: string;
  /** Import-name prefix (e.g. `'@acme'`), used ONLY by the part-B public-name rule. */
  scope?: string;
  /**
   * Path to the tsconfig that resolves scoped-package imports (`@scope/pkg`) to
   * their source, for boundaries classification. A relative path resolves under
   * `rootDir`; an absolute path is used as-is. It must name one file. Default:
   * the first of `<rootDir>/tsconfig.json` and `<rootDir>/jsconfig.json` that
   * exists; with neither, imports resolve without a tsconfig.
   */
  tsconfigPath?: string;
};
