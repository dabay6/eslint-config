/** Minimal shape of an export specifier (`export { local as exported }`) at rule runtime. */
export type ExportSpecifier = {
  local?: { name?: string };
};
