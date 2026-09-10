/** Options for the `prefer-relative-import` rule. */
export type PreferRelativeImportOption = {
  /** Alias pattern (`@feat/*`, `#src/*`, …) to its absolute posix target paths. */
  aliases?: Record<string, string[]>;
  /** Absolute posix `baseUrl` directory, enabling bare baseUrl-relative resolution. */
  baseUrl?: string;
  /** Absolute posix project root, enabling Vite-style `/src/…` resolution. */
  rootDir?: string;
};
