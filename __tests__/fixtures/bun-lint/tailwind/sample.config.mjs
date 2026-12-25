import { withTailwind, withTypescript } from '@dabay6/eslint-config';
import path from 'node:path';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withTailwind(),
  { settings: { tailwindcss: { config: path.join(import.meta.dirname, 'tailwind.config.cjs') } } },
];
