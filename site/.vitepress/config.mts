import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { type DefaultTheme, defineConfig } from 'vitepress';

/** The rule docs, `src/rules/<rule>.md`, which the Rules sidebar lists (RULES-5). */
const RULES_DIR = fileURLToPath(new URL('../../src/rules/', import.meta.url));

/** Every rule's name, from its doc's file name, sorted. */
const RULE_NAMES = fs
  .readdirSync(RULES_DIR)
  .filter((file) => {
    return file.endsWith('.md');
  })
  .map((file) => {
    return file.slice(0, -'.md'.length);
  })
  .sort();

/** The Guide sidebar, in the reading order of GUIDE-1. */
const GUIDE_SIDEBAR: DefaultTheme.SidebarItem[] = [
  {
    items: [
      { link: '/guide/', text: 'Install and set up' },
      { link: '/guide/presets', text: 'Presets' },
    ],
    text: 'Getting started',
  },
  {
    items: [
      { link: '/guide/zod', text: 'Zod' },
      { link: '/guide/jsx', text: 'React, Ink, Preact' },
      { link: '/guide/html', text: 'HTML and htmx' },
    ],
    text: 'Opt-in presets',
  },
  {
    items: [
      { link: '/guide/configuration', text: 'overrides' },
      { link: '/guide/gitignore', text: 'gitignore' },
      { link: '/guide/id-length', text: 'idLength' },
      { link: '/guide/import-sorting', text: 'internalPatterns, namedGroups' },
      { link: '/guide/import-paths', text: 'importPaths' },
      { link: '/guide/tsconfig-root-dir', text: 'tsconfigRootDir' },
      { link: '/guide/unsafe', text: 'unsafe' },
      { link: '/guide/test-files', text: 'testFiles' },
      { link: '/guide/tsconfig-projects', text: 'testFiles.project, projectOverrides' },
    ],
    text: 'Configuration',
  },
  {
    items: [
      { link: '/guide/boundaries', text: 'withArchitecture' },
      { link: '/guide/modularity', text: 'withModularity' },
      { link: '/guide/workspace', text: 'withWorkspace' },
    ],
    text: 'Architectural boundaries',
  },
  { items: [{ link: '/guide/biome', text: 'Using Biome' }], text: 'Formatter' },
  { items: [{ link: '/guide/bun-lint', text: 'Using bun lint' }], text: 'Linter' },
  {
    items: [
      { link: '/guide/exports', text: 'Exports' },
      { link: '/guide/appended-blocks', text: 'Appended blocks' },
      { link: '/guide/plugin', text: 'Rules without the presets' },
      { link: '/guide/config-inspector', text: 'Inspecting the config' },
      { link: '/guide/stock-rules', text: 'Enforced stock rules' },
      { link: '/guide/test-file-exemptions', text: 'Test-file exemptions' },
    ],
    text: 'Reference',
  },
];

/** The Rules sidebar: the index, then one entry per rule doc (RULES-5). */
const RULES_SIDEBAR: DefaultTheme.SidebarItem[] = [
  { link: '/rules/', text: 'Overview' },
  {
    items: RULE_NAMES.map((rule) => {
      return { link: `/rules/${rule}`, text: rule };
    }),
    text: 'Rules',
  },
];

export default defineConfig({
  base: '/eslint-config/',
  cleanUrls: true,
  description: 'Shared ESLint flat config and custom type-hygiene rules for dabay6 Node projects.',
  themeConfig: {
    nav: [
      { activeMatch: '^/guide/', link: '/guide/', text: 'Guide' },
      { activeMatch: '^/rules/', link: '/rules/', text: 'Rules' },
    ],
    sidebar: {
      '/guide/': GUIDE_SIDEBAR,
      '/rules/': RULES_SIDEBAR,
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/dabay6/eslint-config' }],
  },
  title: '@dabay6/eslint-config',
});
