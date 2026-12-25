import { withHtml, withTypescript } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withHtml({ templateFiles: ['src/**/*.ts'] }),
];
