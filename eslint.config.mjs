import hsp from './dist/index.js';

export default [
  ...hsp.configs.typescript,
  // Test fixtures are ESLint inputs (they deliberately contain boundary violations)
  // and carry their own tsconfig; do not lint them as repo source.
  { ignores: ['dist/**', 'node_modules/**', '__tests__/fixtures/**'] },
];
