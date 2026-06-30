/** Minimal shape of a tsconfig.json file (only the fields we read). */
export type TsconfigShape = {
  compilerOptions?: { paths?: Record<string, string[]> };
};
