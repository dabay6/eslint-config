/** Shape of a flat-config block carrying a secondary `parserOptions.project`. */
export type TsProjectBlock = {
  files: string[];
  languageOptions: LanguageOptions;
  name: string;
};

/** Shape of `languageOptions` in {@link TsProjectBlock}. */
type LanguageOptions = { parserOptions: ParserOptions };

/** Shape of `parserOptions` in {@link LanguageOptions}. */
type ParserOptions = { project: string; tsconfigRootDir: string };
