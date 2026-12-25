import type { NamedImportGroup } from './named-import-group.type.ts';
import type { RuleOverrides } from './rule-overrides.type.ts';

/** Options for {@link withBase}. */
export type WithBaseOptions = {
  /**
   * Set to `true` in a project that runs on Bun, so `import-x/no-unresolved` accepts `bun` and Bun's
   * `bun:*` modules when ESLint runs on Node, as it usually does in an editor. Under `bun lint` they are
   * accepted either way. Default `false`, so a project that runs on Node is told about such an import.
   */
  bun?: boolean;
  /**
   * When set to `'biome'`, disables the `@stylistic/*` rules a formatter owns
   * (indentation, quotes, line width, spacing) so a Biome-formatted project does
   * not hit unfixable formatting lint errors.
   */
  formatter?: 'biome';
  /**
   * Add the patterns of the `.gitignore` in `tsconfigRootDir` to the global ignores, matched relative
   * to that folder (default `true`). Only that one file is read: not nested `.gitignore` files, not
   * `.git/info/exclude`. The block comes before the package's own ignore list, so a `!` line can't
   * bring back `dist`, `coverage`, `node_modules` or the rest. Set `false` to lint the files the
   * `.gitignore` lists.
   */
  gitignore?: boolean;
  /**
   * Tune the base `id-length` rule. `exceptions` are concatenated onto the
   * defaults (`['_', 'a', 'b', 'e', 'g', 'i', 'r']`); `min` overrides the
   * default of `2`.
   */
  idLength?: IdLength;
  /**
   * Scope the `dabay6/import-paths` block, which carries `dabay6/prefer-relative-import`
   * and (when the project has an alias mechanism) `dabay6/no-relative-parent-import`.
   * `files` defaults to `['**\/src/**']` — every `src` directory at any depth below
   * the config file — so build scripts and root-level config files stay unlinted
   * by the import-shape rules.
   */
  importPaths?: ImportPaths;
  /** Extra `internalPattern` regexes classifying imports as `internal`. */
  internalPatterns?: string[];
  /** Caller-supplied named import groups (scoped pkgs, react, …). */
  namedGroups?: NamedImportGroup[];
  /**
   * Extra rules merged as the **final** config block (`dabay6/overrides`), so they
   * win last (flat-config is last-wins). The universal, typed escape hatch for
   * arbitrary per-consumer rule-severity changes. The factory you call owns this
   * block; inner factory calls do not re-append it. Every rule the package bundles
   * is typed, so its name autocompletes and its options are checked; any other
   * rule name is accepted with any options.
   */
  overrides?: RuleOverrides;
  /**
   * Directory holding the project `tsconfig.json` / `jsconfig.json` and
   * `package.json`, from which import aliases are discovered (defaults to
   * `process.cwd()`).
   */
  tsconfigRootDir?: string;
};

/** Shape of `idLength` in {@link WithBaseOptions}. */
type IdLength = { exceptions?: string[]; min?: number };

/** Shape of `importPaths` in {@link WithBaseOptions}. */
type ImportPaths = { files?: string[] };
