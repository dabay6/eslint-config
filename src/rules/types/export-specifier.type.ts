/** Minimal shape of an export specifier (`export { local as exported }`) at rule runtime. */
export type ExportSpecifier = {
  local?: Local;
};

/** Shape of `local` in {@link ExportSpecifier}. */
type Local = { name?: string };
