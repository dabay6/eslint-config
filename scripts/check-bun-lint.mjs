/**
 * Runs `bun lint` and ESLint over every sample set and fails when they disagree (CHECK-1 to CHECK-7):
 * on what they report, on what `--fix` leaves, or because one of them could not lint everything. Run
 * after `npm run build`: the samples import the built package, as a consumer does.
 *
 * Each linter gets its own copy of each set under `.bun-lint/`, which git ignores. The copies have to be
 * inside the repository, so the samples' `@dabay6/eslint-config` resolves to this package.
 */
import { ESLint } from 'eslint';
import fs from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { plugin as typescriptPlugin } from 'typescript-eslint';

import { differencesOf, findingsOf } from './bun-lint/compare.mjs';
import { gapsOf } from './bun-lint/coverage.mjs';
import { BUN, lint, run, textsOf } from './bun-lint/linters.mjs';
import { SAMPLE_SETS } from './bun-lint/sample-sets.mjs';

/** The repository's root. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Where the sample sets and the fixture projects they start from live. */
const FIXTURES = path.join(ROOT, '__tests__', 'fixtures');

/** Where each run's copies go. */
const COPIES = path.join(ROOT, '.bun-lint');

/** How many type-aware rules the `typescript` set has to break (SAMPLE-5). */
const TYPE_AWARE_NEEDED = 10;

/** Processors one sample set keeps busy, with both linters running. */
const PROCESSORS_PER_SET = 4;

/** The newest change time of a file under `folder`, in milliseconds, or 0 when the folder is missing. */
const newestChange = (folder) => {
  if (!fs.existsSync(folder)) {
    return 0;
  }

  return Math.max(
    0,
    ...fs.readdirSync(folder, { recursive: true }).map((file) => {
      return fs.statSync(path.join(folder, String(file))).mtimeMs;
    })
  );
};

/**
 * Copies a sample set, laid over the fixture project it starts from, to `to`. The set's config gets its
 * real name only there: under it, ESLint would use it for any fixture file linted by path.
 */
const copySet = ({ base, name }, to) => {
  if (base !== undefined) {
    fs.cpSync(path.join(FIXTURES, base), to, { recursive: true });
  }

  fs.cpSync(path.join(FIXTURES, 'bun-lint', name), to, { recursive: true });
  fs.renameSync(path.join(to, 'sample.config.mjs'), path.join(to, 'eslint.config.mjs'));
};

/** What one linter reports on its copy of a set, and the files its `--fix` leaves. */
const outcomeOf = async (linter, root) => {
  const report = await lint(linter, root);

  await lint(linter, root, true);

  return { findings: findingsOf(report, root), fixed: textsOf(root), report };
};

/** The rules the config in `root` turns on for any of the files in `report`. */
const enabledRules = async (root, report) => {
  const eslint = new ESLint({ cwd: root });
  const configs = await Promise.all(
    report.map((file) => {
      return eslint.calculateConfigForFile(file.filePath);
    })
  );

  return [
    ...new Set(
      configs.flatMap((config) => {
        return Object.entries(config.rules ?? {})
          .filter(([, setting]) => {
            return setting[0] !== 0;
          })
          .map(([rule]) => {
            return rule;
          });
      })
    ),
  ];
};

/** The rules a report has findings from, each once. */
const reportedRules = (report) => {
  return [
    ...new Set(
      report.flatMap((file) => {
        return file.messages
          .map((message) => {
            return message.ruleId;
          })
          .filter((rule) => {
            return rule !== null;
          });
      })
    ),
  ];
};

/** Whether a rule needs TypeScript's types. */
const isTypeAware = (rule) => {
  return typescriptPlugin.rules[rule.replace('@typescript-eslint/', '')]?.meta.docs?.requiresTypeChecking === true;
};

/** Runs both linters over one set, and returns its rules and how the linters differ. */
const checkSet = async (set, copies) => {
  const roots = { bun: path.join(copies, 'bun', set.name), eslint: path.join(copies, 'eslint', set.name) };

  copySet(set, roots.bun);
  copySet(set, roots.eslint);

  const [bun, eslint] = await Promise.allSettled([outcomeOf('bun', roots.bun), outcomeOf('eslint', roots.eslint)]);
  const stopped = [bun, eslint].flatMap((outcome) => {
    return outcome.status === 'rejected' ? [outcome.reason.message] : [];
  });

  if (stopped.length > 0) {
    return { enabled: [], findings: 0, problems: stopped, reported: [], set, stopped: true };
  }

  return {
    enabled: await enabledRules(roots.eslint, eslint.value.report),
    findings: eslint.value.findings.length,
    problems: differencesOf(bun.value, eslint.value),
    reported: reportedRules(eslint.value.report),
    set,
    stopped: false,
  };
};

/** Runs `check` on each item, at most `limit` at a time, and returns the results in order. */
const mapLimited = async (items, limit, check) => {
  const results = [];
  const queue = [...items.entries()];
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
      const [index, item] = next;

      results[index] = await check(item);
    }
  };

  await Promise.all(Array.from({ length: limit }, worker));

  return results;
};

/** Stops the check when the built package is missing or older than its source, or the pinned Bun isn't there whole. */
const requireSetup = async () => {
  if (newestChange(path.join(ROOT, 'dist')) <= newestChange(path.join(ROOT, 'src'))) {
    throw new Error('dist is missing or older than src: run `npm run build` first');
  }

  const { version } = JSON.parse(fs.readFileSync(path.join(BUN, '..', '..', 'package.json'), 'utf8'));
  const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).devDependencies.bun;

  if (version !== pinned) {
    throw new Error(`package.json pins bun ${pinned}, but ${version} is installed: run \`npm install\``);
  }

  const installed = await run(BUN, ['--version'], ROOT);

  if (installed.stdout.trim() !== version) {
    throw new Error(`the bun package is ${version}, but its program did not say so: run \`npm rebuild bun\``);
  }

  return version;
};

/**
 * Adds to each result what its set is missing (SAMPLE-4 and SAMPLE-5). Every set is measured against the
 * `typescript` one, so when a linter stopped there, that failure stands alone.
 */
const addGaps = (results) => {
  const typescript = results.find((result) => {
    return result.set.name === 'typescript';
  });

  if (typescript.stopped) {
    return;
  }

  const typeAware = typescript.reported.filter(isTypeAware);

  if (typeAware.length < TYPE_AWARE_NEEDED) {
    typescript.problems.push(`findings from ${typeAware.length} type-aware rules, needs ${TYPE_AWARE_NEEDED}`);
  }

  for (const result of results.filter(({ stopped }) => {
    return !stopped;
  })) {
    result.problems.push(...gapsOf(result.set, result.enabled, result.reported, typescript.enabled));
  }
};

/** Runs the whole check, and returns whether it passed. */
const main = async () => {
  const version = await requireSetup();

  fs.mkdirSync(COPIES, { recursive: true });

  const copies = fs.mkdtempSync(path.join(COPIES, 'run-'));

  try {
    const limit = Math.max(1, Math.floor(availableParallelism() / PROCESSORS_PER_SET));
    const results = await mapLimited(SAMPLE_SETS, limit, (set) => {
      return checkSet(set, copies);
    });

    addGaps(results);

    for (const { findings, problems, set } of results) {
      process.stdout.write(`${problems.length === 0 ? 'ok  ' : 'FAIL'} ${set.name}: ${findings} findings\n`);

      for (const problem of problems) {
        process.stdout.write(`  - ${problem}\n`);
      }
    }

    const failed = results.filter((result) => {
      return result.problems.length > 0;
    });

    process.stdout.write(
      failed.length === 0
        ? `check:bun-lint: Bun ${version} and ESLint ${ESLint.version} agree on all ${results.length} sample sets\n`
        : `check:bun-lint: ${failed.length} of ${results.length} sample sets failed\n`
    );

    return failed.length === 0;
  } finally {
    fs.rmSync(copies, { force: true, recursive: true });
  }
};

process.exitCode = (await main()) ? 0 : 1;
