/** Minimal shape of a tsconfig.json file (only the fields we read). */
export type TsconfigShape = {
  compilerOptions?: CompilerOptions;
};

/** Shape of `compilerOptions` in {@link TsconfigShape}. */
type CompilerOptions = { baseUrl?: string; paths?: Record<string, string[]> };
