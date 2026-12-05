import { ESLint, type Rule } from 'eslint';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';
import { withInk } from '@/ink.ts';
import { dabay6Plugin } from '@/plugin.ts';
import { withPreact } from '@/preact.ts';
import { withReact } from '@/react.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';

/** Package root: ESLint's working directory, and the base of every probe path. */
const PKG_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Where the rule sources and their docs live. */
const RULES_DIR = path.join(PKG_ROOT, 'src', 'rules');

/** A project with a `tsconfig.json` and no path alias (DOC-8b). */
const NO_ALIAS_ROOT = fileURLToPath(new URL('./fixtures/alias-ts-nopaths', import.meta.url));

/** The README, read once. */
const README = fs.readFileSync(path.join(PKG_ROOT, 'README.md'), 'utf8');

/** The documentation site's guide pages (GUIDE-1). */
const GUIDE_DIR = path.join(PKG_ROOT, 'site', 'guide');

/** The site's Rules index, which holds the rules table (RULES-4), read once. */
const RULES_INDEX = fs.readFileSync(path.join(PKG_ROOT, 'site', 'rules', 'index.md'), 'utf8');

/** Every registered rule name, sorted. */
const RULE_NAMES = Object.keys(dabay6Plugin.rules).sort();

/** The probe file for rules scoped to one file type (DOC-8d); every other rule uses `x.ts`. */
const PROBES: Record<string, string> = {
  'no-children-prop': 'x.tsx',
  'no-jsx-ternary': 'x.tsx',
  'props-name-suffix': 'x.props.ts',
};

/** A rule's facts as the presets produce them. */
type Facts = { presets: string[]; severity: string; testFiles: string };

/** One `withBase` preset: its name, as the docs write it, and an ESLint engine running it. */
type Preset = { engine: ESLint; name: string };

/** What `calculateConfigForFile` resolves for one file, as far as this test reads it. */
type ResolvedConfig = { rules?: Record<string, unknown[]> };

/**
 * An ESLint engine running one preset, with no config file of its own.
 *
 * @param config - The preset's config array
 * @returns An engine whose `calculateConfigForFile` resolves that preset
 */
const engineFor = (config: unknown): ESLint => {
  return new ESLint({
    cwd: PKG_ROOT,
    overrideConfig: config as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
};

/** The `withBase` presets, in the order the docs list them (DOC-8b). */
const PRESETS: Preset[] = [
  { engine: engineFor(withBase({ tsconfigRootDir: NO_ALIAS_ROOT })), name: 'base' },
  { engine: engineFor(withTypescript({ tsconfigRootDir: NO_ALIAS_ROOT })), name: 'typescript' },
  { engine: engineFor(withReact({ tsconfigRootDir: NO_ALIAS_ROOT })), name: 'react' },
  { engine: engineFor(withInk({ tsconfigRootDir: NO_ALIAS_ROOT })), name: 'ink' },
  { engine: engineFor(withPreact({ tsconfigRootDir: NO_ALIAS_ROOT })), name: 'preact' },
  { engine: engineFor(withVue({ tsconfigRootDir: NO_ALIAS_ROOT })), name: 'vue' },
];

/** Resolved rules per `preset:file`, so each file is resolved once per preset. */
const resolved = new Map<string, Promise<Record<string, unknown[]> | undefined>>();

/**
 * The severity a preset gives a rule for a file under `src/`: 0 when the
 * preset has no config for the file or leaves the rule off.
 *
 * @param preset - The preset to ask
 * @param file - The file's path below `src/`
 * @param rule - The rule's name, without the `dabay6/` prefix
 * @returns 0, 1 or 2
 */
const severityOf = async (preset: Preset, file: string, rule: string): Promise<number> => {
  const key = `${preset.name}:${file}`;

  if (!resolved.has(key)) {
    const pending = preset.engine.calculateConfigForFile(path.join(PKG_ROOT, 'src', file)) as Promise<
      ResolvedConfig | undefined
    >;

    resolved.set(
      key,
      pending.then((config) => {
        return config?.rules;
      }),
    );
  }

  const setting = (await resolved.get(key))?.[`dabay6/${rule}`];
  const level = setting?.[0];

  return typeof level === 'number' ? level : 0;
};

/**
 * Works out a rule's facts from the presets themselves (DOC-8a, DOC-8b, DOC-8d).
 *
 * @param rule - The rule's name
 * @returns The presets that turn it on, its severity, and whether it is on in test files
 */
const actualFacts = async (rule: string): Promise<Facts> => {
  const probe = PROBES[rule] ?? 'x.ts';
  const jsTwin = probe.replace(/\.tsx?$/, '.js');
  const testTwin = path.join('__tests__', probe.replace(/\.(tsx?)$/, '.test.$1'));
  const presets: string[] = [];
  const levels = new Set<number>();
  let testFiles = '';

  for (const preset of PRESETS) {
    const typed = await severityOf(preset, probe, rule);
    const level = Math.max(typed, await severityOf(preset, jsTwin, rule));

    if (level > 0) {
      presets.push(preset.name);
      levels.add(level);

      if (testFiles === '' && typed > 0) {
        testFiles = (await severityOf(preset, testTwin, rule)) > 0 ? 'on' : 'off';
      }
    }
  }

  const severity = [...levels]
    .map((level) => {
      return level === 2 ? 'error' : 'warn';
    })
    .join(' + ');

  return { presets, severity, testFiles };
};

/**
 * The Fixable fact a rule's `meta` implies (DOC-8c).
 *
 * @param meta - The rule's metadata
 * @returns `autofix`, `suggestions`, both, or `no`
 */
const expectedFixable = (meta: Rule.RuleMetaData | undefined): string => {
  const kinds = [
    ...(meta?.fixable === undefined ? [] : ['autofix']),
    ...(meta?.hasSuggestions === true ? ['suggestions'] : []),
  ];

  return kinds.length === 0 ? 'no' : kinds.join(', ');
};

/**
 * Reads one item of a doc's facts list.
 *
 * @param doc - The doc's Markdown
 * @param label - The item's label, such as `Presets`
 * @returns The item's text, or an empty string when it is missing
 */
const docFact = (doc: string, label: string): string => {
  const match = new RegExp(String.raw`^- \*\*${label}:\*\* (.+)$`, 'm').exec(doc);

  return match?.[1] ?? '';
};

/**
 * The Rules index's table row for a rule, split into its cells.
 *
 * @param rule - The rule's name
 * @returns The rule, wired-in, severity and description cells, or undefined when there is no row
 */
const indexRow = (rule: string): string[] | undefined => {
  const line = RULES_INDEX.split('\n').find((row) => {
    return row.startsWith(`| [\`${rule}\`](/rules/${rule}) |`);
  });

  return line?.slice(2, -2).split(' | ');
};

/**
 * The preset names in a Presets cell, without the bracketed text after them.
 *
 * @param cell - A rules-table "Wired in" cell or a doc's Presets item
 * @returns The preset names, in order
 */
const presetList = (cell: string): string[] => {
  return cell
    .replace(/\s*\(.*\)$/, '')
    .split(', ')
    .map((preset) => {
      return preset.replaceAll('`', '');
    });
};

/**
 * Reads a rule's doc.
 *
 * @param rule - The rule's name
 * @returns The doc's Markdown
 */
const readDoc = (rule: string): string => {
  return fs.readFileSync(path.join(RULES_DIR, `${rule}.md`), 'utf8');
};

/**
 * Reads a guide page.
 *
 * @param page - The page's file name, without `.md`
 * @returns The page's Markdown
 */
const readGuide = (page: string): string => {
  return fs.readFileSync(path.join(GUIDE_DIR, `${page}.md`), 'utf8');
};

describe('rule docs', () => {
  test('every registered rule has a doc, and every doc names a registered rule (DOC-1, DOC-8)', () => {
    const docs = fs
      .readdirSync(RULES_DIR)
      .filter((file) => {
        return file.endsWith('.md');
      })
      .map((file) => {
        return file.slice(0, -'.md'.length);
      })
      .sort();

    expect(docs).toEqual(RULE_NAMES);
  });

  test.each(RULE_NAMES)('%s: the doc has the title and the four facts (DOC-2, DOC-8c)', (rule) => {
    const doc = readDoc(rule);
    const meta = (dabay6Plugin.rules[rule] as Rule.RuleModule).meta;

    expect(doc.split('\n')[0]).toBe(`# dabay6/${rule}`);
    expect(doc).toContain('\n## Rule details\n');
    expect(doc).toContain('\n## Options\n');
    expect(docFact(doc, 'Fixable')).toBe(expectedFixable(meta));
    expect(['off', 'on']).toContain(docFact(doc, 'Test files'));
  });

  test.each(RULE_NAMES)('%s: the rules index row matches the doc and the rule (DOC-5, DOC-8a, CHECK-1)', (rule) => {
    const doc = readDoc(rule);
    const description = (dabay6Plugin.rules[rule] as Rule.RuleModule).meta?.docs?.description ?? '';
    const row = indexRow(rule);

    expect(row).toHaveLength(4);
    expect(row?.[1]).toBe(docFact(doc, 'Presets'));
    expect(row?.[2]).toBe(docFact(doc, 'Severity'));
    expect(row?.[3]).toBe(description);
    expect(description).not.toMatch(/[|\n]/);
  });

  test.each(RULE_NAMES)('%s: the facts match what the presets do (DOC-8a, DOC-8b, DOC-8d)', async (rule) => {
    const doc = readDoc(rule);
    const facts = await actualFacts(rule);

    expect(presetList(docFact(doc, 'Presets'))).toEqual(facts.presets);
    expect(docFact(doc, 'Severity')).toBe(facts.severity);
    expect(docFact(doc, 'Test files')).toBe(facts.testFiles);
  });

  test('the exemptions page lists exactly the rules that are off in test files (DOC-4, CHECK-1)', async () => {
    const page = readGuide('test-file-exemptions');
    const listed = [...(page.split('\n\n')[1] ?? '').matchAll(/\[`([a-z-]+)`\]\(\/rules\/\1\)/g)]
      .map((match) => {
        return match[1];
      })
      .sort();
    const off: string[] = [];

    for (const rule of RULE_NAMES) {
      if ((await actualFacts(rule)).testFiles === 'off') {
        off.push(rule);
      }
    }

    expect(listed).toEqual(off);
  });

  test('no guide page or README keeps long-form rule notes (DOC-3, CHECK-1)', () => {
    const pages = fs
      .readdirSync(GUIDE_DIR)
      .filter((file) => {
        return file.endsWith('.md');
      })
      .map((file) => {
        return readGuide(file.slice(0, -'.md'.length));
      });

    for (const text of [README, ...pages]) {
      expect(text).not.toContain('### Rule notes');
    }
  });

  test('the config inspector page shows the command (DOC-9, CHECK-1)', () => {
    expect(readGuide('config-inspector')).toContain('npx @eslint/config-inspector');
  });

  test('the README has none of the sections that moved to the site (README-2, CHECK-2a)', () => {
    expect(README).not.toContain('\n## Custom rules\n');
    expect(README).not.toContain('\n### Test-file exemptions\n');
    expect(README).not.toContain('\n## Per-consumer configuration\n');
  });

  test('the importPaths guide page that a rule doc links to exists (CHECK-2b)', () => {
    expect(fs.existsSync(path.join(GUIDE_DIR, 'import-paths.md'))).toBe(true);
  });
});
