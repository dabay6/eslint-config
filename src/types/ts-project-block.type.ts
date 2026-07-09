/** Shape of a flat-config block carrying a secondary `parserOptions.project`. */
export type TsProjectBlock = {
  files: string[];
  languageOptions: { parserOptions: { project: string; tsconfigRootDir: string } };
  name: string;
};
