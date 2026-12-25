/**
 * The sample sets of `npm run check:bun-lint`, one per factory (SAMPLE-1). Each is a folder under
 * `__tests__/fixtures/bun-lint/` with its own ESLint config, stored as `sample.config.mjs`, laid over
 * `base`, an existing fixture project, when it names one.
 *
 * `cover` says what ESLint has to report for agreement to mean something (SAMPLE-4): `every-plugin`
 * needs a finding from every plugin the set's config turns on; `own-rules` needs one from every plugin
 * the `typescript` set doesn't have, and findings from the rules the set's own factory adds.
 */
export const SAMPLE_SETS = [
  { cover: 'every-plugin', name: 'base' },
  { cover: 'every-plugin', name: 'typescript' },
  { cover: 'every-plugin', name: 'vue' },
  { cover: 'own-rules', name: 'react' },
  { base: 'preact-app', cover: 'own-rules', name: 'preact' },
  { base: 'ink-app', cover: 'own-rules', name: 'ink' },
  { cover: 'own-rules', name: 'html' },
  { cover: 'own-rules', name: 'html-templates' },
  { cover: 'own-rules', name: 'zod' },
  { cover: 'own-rules', name: 'tailwind' },
  { base: 'arch-app', cover: 'own-rules', name: 'architecture' },
  { base: 'mod-pkg', cover: 'own-rules', name: 'modularity' },
  { base: 'workspace', cover: 'own-rules', name: 'workspace' },
];
