/** The `baseUrl`/`paths` a project's tsconfig or jsconfig contributes, with directories made absolute. */
export type CompilerOptionsSource = {
  /** Absolute `baseUrl`, only when the config actually sets one. */
  baseUrl?: string;
  /** Alias patterns to their still-relative target strings. */
  paths?: Record<string, string[]>;
  /** Absolute directory the `paths` targets are relative to (the config that declared them). */
  pathsBase?: string;
};
