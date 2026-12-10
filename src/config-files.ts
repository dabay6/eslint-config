/**
 * Config file names probed, in order, for a project's `baseUrl`/`paths`. Alias
 * discovery (`resolveAliasMap`) and the boundaries resolver default
 * (`boundariesBlock`) both read this list — a single source of truth, so the two
 * never disagree about which file holds a project's aliases.
 */
export const CONFIG_FILES = ['tsconfig.json', 'jsconfig.json'];
