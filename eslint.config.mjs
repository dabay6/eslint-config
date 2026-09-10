import dabay6 from './dist/index.js';

export default [
  ...dabay6.configs.typescript,
  // Test fixtures are ESLint inputs (they deliberately contain rule violations)
  // and carry their own tsconfig; do not lint them as repo source.
  { ignores: ['dist/**', 'node_modules/**', '__tests__/fixtures/**'] },
];
