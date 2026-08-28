/** A single package.json `imports` target: a bare path, or a conditional-exports object. */
export type ImportTarget = Record<string, string | undefined> | string;
