/**
 * The slice of the TypeScript compiler API used to read a tsconfig/jsconfig.
 * Declared structurally rather than imported from `typescript`, so the package
 * never pulls TypeScript into its public type graph — it is an optional peer,
 * loaded lazily at runtime and absent in JavaScript-only projects.
 */
export type TypescriptConfigApi = {
  parseJsonConfigFileContent: (config: unknown, host: unknown, basePath: string) => ParsedConfig;
  readConfigFile: (fileName: string, readFile: (name: string) => string | undefined) => ReadConfigResult;
  sys: ConfigHost;
};

/** The `ts.sys` members used to read config files. */
type ConfigHost = { readFile: (name: string) => string | undefined };

/** Compiler options as TypeScript resolves them: `baseUrl` absolute, `paths` still relative. */
type ParsedCompilerOptions = {
  baseUrl?: string;
  paths?: Record<string, string[]>;
  /** Absolute directory of the config that declared `paths` — the base for relative targets. */
  pathsBasePath?: string;
};

/** The subset of `ts.parseJsonConfigFileContent`'s result we consume. */
type ParsedConfig = { options: ParsedCompilerOptions };

/** The subset of `ts.readConfigFile`'s result we consume. */
type ReadConfigResult = { config?: unknown; error?: unknown };
