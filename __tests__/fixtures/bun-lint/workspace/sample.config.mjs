import { withTypescript, withWorkspace } from '@dabay6/eslint-config';

export default [
  ...withTypescript({ tsconfigRootDir: import.meta.dirname }),
  ...withWorkspace({
    crossCutting: ['test-utils'],
    graph: {
      core: ['types'],
      shell: { canImport: ['core'], path: 'apps/*' },
      'test-utils': ['core', 'types'],
      types: [],
      ui: ['core', 'types'],
    },
    rootDir: import.meta.dirname,
    scope: '@fix',
  }),
];
