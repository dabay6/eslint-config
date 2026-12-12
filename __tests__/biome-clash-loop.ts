import { ESLint } from 'eslint';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import type { Clash } from './types/clash.type.ts';
import type { LoopResult } from './types/loop-result.type.ts';
import type { Pairing } from './types/pairing.type.ts';

type BiomeDiagnostic = {
  category?: string;
  location?: { path?: string; start?: { line: number } };
  message?: string;
};

type BiomeReport = { diagnostics: BiomeDiagnostic[] };

type Report = { biome: Map<string, string[]>; eslint: Map<string, string[]> };

type Texts = Map<string, string>;

/** The most rounds the loop runs before a file still changing is a CLASH-1 (LOOP-2). */
export const MAX_ROUNDS = 5;

const require = createRequire(import.meta.url);
const BIOME_BIN = require.resolve('@biomejs/biome/bin/biome');
const SETUP_CATEGORIES = ['configuration', 'deserialize'];
const SUPPRESSION = /eslint-disable|eslint-enable|biome-ignore/;

/** Throw a setup error: something went wrong with the run itself, not with the code (LOOP-3). */
const setupError = (message: string): never => {
  throw new Error(`setup error: ${message}`);
};

/** Run Biome with Node, no shell, in `cwd` (LOOP-3). */
const runBiome = (cwd: string, args: string[]) => {
  const run = spawnSync(process.execPath, [BIOME_BIN, ...args], { cwd, encoding: 'utf8' });

  if (run.error) {
    setupError(`Biome could not start: ${run.error.message}`);
  }

  return run.stdout;
};

/** Write each text to its copy in `dir`. */
const writeCopies = (dir: string, texts: Texts) => {
  for (const [file, text] of texts) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  }
};

/** Read each copy in `dir` back. */
const readCopies = (dir: string, files: string[]): Texts => {
  return new Map(
    files.map((file) => {
      return [file, fs.readFileSync(path.join(dir, file), 'utf8')];
    })
  );
};

/**
 * Read Biome's JSON report into entries grouped by file, each `biome:<category> line <n>`. A report
 * that can't be read, a diagnostic about the run rather than the code, or one about a file not in
 * `files`, is a setup error (LOOP-3).
 */
export const parseBiomeReport = (stdout: string, files: string[]) => {
  let report: BiomeReport;

  try {
    report = JSON.parse(stdout) as BiomeReport;
  } catch {
    return setupError(`Biome printed no JSON report: ${stdout.slice(0, 200)}`);
  }

  const byFile = new Map<string, string[]>(
    files.map((file) => {
      return [file, []];
    })
  );

  for (const diagnostic of report.diagnostics) {
    const category = diagnostic.category ?? '';
    const file = diagnostic.location?.path;

    if (file === undefined || SETUP_CATEGORIES.includes(category) || category.startsWith('internalError')) {
      setupError(`${category}: ${diagnostic.message ?? ''}`);
    }

    const entries = byFile.get(path.normalize(file!));

    if (entries === undefined) {
      return setupError(`${category}: diagnostic for a file not in the list: ${file}`);
    }

    entries.push(`biome:${category} line ${diagnostic.location?.start?.line ?? 0}`);
  }

  return byFile;
};

/** Biome's report on the copies in `dir` (LOOP-2a). */
const biomeReport = (dir: string, presetFile: string, files: string[]) => {
  return parseBiomeReport(
    runBiome(dir, ['check', '--reporter=json', '--max-diagnostics=none', `--config-path=${presetFile}`, '.']),
    files
  );
};

/** ESLint's report on each text, each entry `eslint:<rule> line <n>` (LOOP-2a). */
const eslintReport = async (eslint: ESLint, root: string, texts: Texts) => {
  const byFile = new Map<string, string[]>();

  for (const [file, text] of texts) {
    const [result] = await eslint.lintText(text, { filePath: path.join(root, file) });

    byFile.set(
      file,
      result.messages.map((message) => {
        return `eslint:${message.ruleId ?? 'parse'} line ${message.line}`;
      })
    );
  }

  return byFile;
};

/** Both tools' reports on `texts` (LOOP-2a). */
const reportOn = async (pairing: Pairing, dir: string, presetFile: string, eslint: ESLint, texts: Texts) => {
  writeCopies(dir, texts);

  return {
    biome: biomeReport(dir, presetFile, pairing.files),
    eslint: await eslintReport(eslint, pairing.root, texts),
  } satisfies Report;
};

/** The rule names in report entries, without their lines, sorted and unique. */
const rulesOf = (entries: string[]) => {
  return [
    ...new Set(
      entries.map((entry) => {
        return entry.replace(/ line \d+$/, '');
      })
    ),
  ].sort();
};

/** The lines that differ between two texts, as `-` and `+` lines with their numbers (CLASH-1). */
export const lineDiff = (before: string, after: string) => {
  const oldLines = before.split('\n');
  const newLines = after.split('\n');
  const out: string[] = [];

  for (let i = 0; i < Math.max(oldLines.length, newLines.length); i++) {
    if (oldLines[i] !== newLines[i]) {
      out.push(`${i + 1} - ${oldLines[i] ?? ''}`, `${i + 1} + ${newLines[i] ?? ''}`);
    }
  }

  return out.join('\n');
};

/** The suppression comment lines in a text, trimmed (CLASH-3). */
export const suppressionLines = (text: string) => {
  return text
    .split('\n')
    .filter((line) => {
      return SUPPRESSION.test(line);
    })
    .map((line) => {
      return line.trim();
    });
};

/** The suppression comment lines `before` holds more copies of than `after` does, one per copy lost (CLASH-3). */
export const lostSuppressions = (before: string, after: string) => {
  const kept = suppressionLines(after);

  return suppressionLines(before).filter((comment) => {
    const index = kept.indexOf(comment);

    if (index === -1) {
      return true;
    }

    kept.splice(index, 1);

    return false;
  });
};

/** One round: Biome on the copies, then ESLint on each file (LOOP-2). */
const round = async (dir: string, presetFile: string, fixer: ESLint, pairing: Pairing, texts: Texts) => {
  writeCopies(dir, texts);
  runBiome(dir, ['check', '--write', `--config-path=${presetFile}`, '.']);

  const afterBiome = readCopies(dir, pairing.files);
  const afterEslint: Texts = new Map();

  for (const [file, text] of afterBiome) {
    const [result] = await fixer.lintText(text, { filePath: path.join(pairing.root, file) });

    afterEslint.set(file, result.output ?? text);
  }

  return { afterBiome, afterEslint };
};

/** Every ESLint rule the reports name, without the `eslint:` prefix (LOOP-2a, KNOWN-2). */
const eslintRulesOf = (reports: (Report | undefined)[]) => {
  const rules = new Set<string>();

  for (const report of reports) {
    for (const entries of report?.eslint.values() ?? []) {
      for (const rule of rulesOf(entries)) {
        rules.add(rule.replace(/^eslint:/, ''));
      }
    }
  }

  return rules;
};

/** What the loop left, for finding one file's clashes. */
type Outcome = {
  end: Texts;
  final: Report;
  initial: Texts;
  lastStart: Report | undefined;
  start: Texts;
  unsettled: string[];
};

/** One file's clashes: CLASH-1 when it never settled, else CLASH-2 for any report, and CLASH-3 for lost comments. */
const clashesOf = (pairing: Pairing, file: string, outcome: Outcome): Clash[] => {
  const { end, final, initial, lastStart, start, unsettled } = outcome;
  const clashes: Clash[] = [];

  if (unsettled.includes(file)) {
    clashes.push({
      detail: lineDiff(start.get(file)!, end.get(file)!),
      file,
      items: rulesOf([...lastStart!.biome.get(file)!, ...lastStart!.eslint.get(file)!]),
      kind: 'CLASH-1',
      pairing: pairing.name,
    });
  } else {
    const entries = [...final.biome.get(file)!, ...final.eslint.get(file)!];

    if (entries.length > 0) {
      clashes.push({
        detail: entries.join('\n'),
        file,
        items: rulesOf(entries),
        kind: 'CLASH-2',
        pairing: pairing.name,
      });
    }
  }

  const lost = lostSuppressions(initial.get(file)!, end.get(file)!);

  if (lost.length > 0) {
    clashes.push({ detail: lost.join('\n'), file, items: lost.sort(), kind: 'CLASH-3', pairing: pairing.name });
  }

  return clashes;
};

/**
 * Run the fix loop over a pairing's sample files and find its clashes (LOOP-1 to LOOP-3, CLASH-1 to
 * CLASH-3). ESLint works in memory; Biome works on copies in a new folder under the operating system's
 * temporary folder, removed when the run ends.
 */
export const runFixLoop = async (pairing: Pairing): Promise<LoopResult> => {
  const presetFile = require.resolve(`@dabay6/biome-config/${pairing.preset}`);
  // typescript-eslint infers a "single run" when CI is set, and then type-checks each file as it is on disk
  // rather than the text it is given. The loop lints changed text in memory, so that inference is turned off.
  const overrideConfig = [
    ...pairing.config,
    { languageOptions: { parserOptions: { disallowAutomaticSingleRunInference: true } } },
  ];
  const options = { cwd: pairing.root, overrideConfig, overrideConfigFile: true } as const;
  const fixer = new ESLint({ ...options, fix: true });
  const reporter = new ESLint(options);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `biome-clash-${pairing.name}-`));

  try {
    const initial: Texts = new Map(
      pairing.files.map((file) => {
        return [file, fs.readFileSync(path.join(pairing.root, file), 'utf8')];
      })
    );
    const first = await round(dir, presetFile, fixer, pairing, initial);
    let start = initial;
    let end = first.afterEslint;
    let rounds = 1;

    while (rounds < MAX_ROUNDS && [...end].some(([file, text]) => { return start.get(file) !== text; })) {
      start = end;
      end = (await round(dir, presetFile, fixer, pairing, start)).afterEslint;
      rounds++;
    }

    const unsettled = pairing.files.filter((file) => {
      return start.get(file) !== end.get(file);
    });
    const final = await reportOn(pairing, dir, presetFile, reporter, end);
    const lastStart = unsettled.length > 0 ? await reportOn(pairing, dir, presetFile, reporter, start) : undefined;
    const outcome = { end, final, initial, lastStart, start, unsettled };

    return {
      afterFirstBiome: first.afterBiome,
      afterFirstEslint: first.afterEslint,
      clashes: pairing.files.flatMap((file) => {
        return clashesOf(pairing, file, outcome);
      }),
      eslintRules: eslintRulesOf([final, lastStart]),
      initial,
      rounds,
    };
  } finally {
    fs.rmSync(dir, { force: true, recursive: true });
  }
};
