import { withModularity, withTypescript } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withModularity({ rootDir: import.meta.dirname }),
];
