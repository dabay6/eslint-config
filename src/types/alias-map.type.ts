/**
 * Import aliases discovered for a project, with every target resolved to an
 * absolute posix path so it can be compared against a linted file's path.
 */
export type AliasMap = {
  /** Alias pattern (`@feat/*`, `#src/*`, …) to its absolute target paths. */
  aliases: Record<string, string[]>;
  /** Absolute `baseUrl` directory, when the tsconfig/jsconfig sets one. */
  baseUrl?: string;
  /** `true` when at least one alias mapping was discovered. */
  hasAliases: boolean;
  /** Absolute posix path of the project root the map was resolved from. */
  rootDir: string;
};
