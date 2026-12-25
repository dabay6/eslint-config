import { withTypescript, withZod } from '@dabay6/eslint-config';

export default [...withTypescript({ tsconfigRootDir: import.meta.dirname }), ...withZod({ version: 4 })];
