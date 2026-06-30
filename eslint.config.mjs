import hsp from './dist/index.js';

export default [
  ...hsp.configs.typescript,
  { ignores: ['dist/**', 'node_modules/**'] },
];
