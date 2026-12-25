/**
 * Compares what two linters reported and what their fixes left (CHECK-2, CHECK-3 and CHECK-5). Nothing
 * here runs a linter or reads a file, so it can be tested in memory.
 */
import path from 'node:path';

/** ESLint's number for a finding of severity `error`. */
const ERROR = 2;

/**
 * One line per finding: file, position, rule and severity. The message is left out, because its wording
 * can differ between the two linters.
 *
 * @param results - A linter's JSON report.
 * @param root - The folder the linter ran in.
 * @returns {string[]} The findings, repeated ones included.
 */
export const findingsOf = (results, root) => {
  return results.flatMap((result) => {
    const file = path.relative(root, result.filePath).split(path.sep).join('/');

    return result.messages.map((message) => {
      const severity = message.severity === ERROR ? 'error' : 'warning';

      return `${file}:${message.line}:${message.column} ${message.ruleId ?? 'no rule'} (${severity})`;
    });
  });
};

/**
 * The entries of `left` that `right` lacks, counting repeats: two in `left` and one in `right` leave one.
 *
 * @param {string[]} left - The entries to look for.
 * @param {string[]} right - The entries to look in.
 * @returns {string[]} The entries only `left` has.
 */
export const onlyIn = (left, right) => {
  const rest = [...right];

  return left.filter((entry) => {
    const index = rest.indexOf(entry);

    if (index === -1) {
      return true;
    }

    rest.splice(index, 1);

    return false;
  });
};

/**
 * What differs between the two linters on one sample set, one line each.
 *
 * @param bun - Bun's findings and its fixed files, each file's text by its path.
 * @param eslint - The same from ESLint.
 * @returns {string[]} The differences, none when the two agree.
 */
export const differencesOf = (bun, eslint) => {
  const files = [...new Set([...Object.keys(bun.fixed), ...Object.keys(eslint.fixed)])].sort();

  return [
    ...onlyIn(bun.findings, eslint.findings).map((finding) => {
      return `only bun lint reports ${finding}`;
    }),
    ...onlyIn(eslint.findings, bun.findings).map((finding) => {
      return `only ESLint reports ${finding}`;
    }),
    ...files.flatMap((file) => {
      return fixDifference(file, bun.fixed[file], eslint.fixed[file]);
    }),
  ];
};

/** The first line where the two fixed texts of `file` part, as a difference, or nothing when they are the same. */
const fixDifference = (file, bunText = '', eslintText = '') => {
  if (bunText === eslintText) {
    return [];
  }

  const bunLines = bunText.split('\n');
  const eslintLines = eslintText.split('\n');
  const index = bunLines.findIndex((line, position) => {
    return line !== eslintLines[position];
  });
  const at = index === -1 ? bunLines.length : index;

  return [
    `--fix leaves ${file} different from line ${at + 1}:\n` +
      `    bun lint: ${bunLines[at] ?? '(end of file)'}\n` +
      `    ESLint:   ${eslintLines[at] ?? '(end of file)'}`,
  ];
};
