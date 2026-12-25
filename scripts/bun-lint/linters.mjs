/** Runs `bun lint` and ESLint on a folder, each as a consumer would, from the versions this repository installs. */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

/** Finds installed packages, which a module can't do with `import` alone. */
const require = createRequire(import.meta.url);

/** The Bun program the `bun` package installs. It has this name on every system. */
export const BUN = path.join(path.dirname(require.resolve('bun/package.json')), 'bin', 'bun.exe');

/** ESLint's command, run with Node. */
const ESLINT = path.join(path.dirname(require.resolve('eslint/package.json')), 'bin', 'eslint.js');

/** The most output kept from a linter, in bytes. */
const MAX_OUTPUT = 64 * 1024 * 1024;

/** How each linter starts. `--no-script` keeps `bun lint` from running this repository's own `lint` script. */
const COMMANDS = {
  bun: { args: ['lint', '--no-script'], program: BUN },
  eslint: { args: [ESLINT], program: process.execPath },
};

/**
 * Runs a program to its end.
 *
 * @param program - The program's path.
 * @param args - Its arguments.
 * @param cwd - The folder it runs in.
 * @param env - Its environment variables, this process's own by default.
 * @returns {Promise<{ code: number, stderr: string, stdout: string }>} Its exit code and what it printed.
 */
export const run = (program, args, cwd, env = process.env) => {
  return new Promise((resolve, reject) => {
    execFile(program, args, { cwd, encoding: 'utf8', env, maxBuffer: MAX_OUTPUT }, (error, stdout, stderr) => {
      if (error != null && typeof error.code !== 'number') {
        reject(error);

        return;
      }

      resolve({ code: error?.code ?? 0, stderr, stdout });
    });
  });
};

/**
 * Lints every file under `root`.
 *
 * Exit code 1 means findings. Anything above it means the linter stopped, or, from Bun, that it
 * skipped a rule or a file (CHECK-4), so it throws, as it does for a file that didn't parse.
 *
 * @param linter - `bun` or `eslint`.
 * @param root - The folder to lint, which holds the ESLint config.
 * @param fix - Whether to write fixes.
 * @returns The linter's JSON report.
 * @throws {Error} When the linter could not lint everything.
 */
export const lint = async (linter, root, fix = false) => {
  const { args, program } = COMMANDS[linter];
  const result = await run(program, [...args, '-f', 'json', ...(fix ? ['--fix'] : []), '.'], root);

  if (result.code > 1) {
    throw new Error(`${linter} could not lint everything (exit ${result.code}):\n${result.stderr || result.stdout}`);
  }

  const report = JSON.parse(result.stdout);
  const broken = report.find((file) => {
    return file.messages.some((message) => {
      return message.fatal === true;
    });
  });

  if (broken !== undefined) {
    throw new Error(`${linter} could not parse ${broken.filePath}`);
  }

  return report;
};

/**
 * Every file under `root` with its text.
 *
 * @param root - The folder to read.
 * @returns Each file's text by its path from `root`, with forward slashes.
 */
export const textsOf = (root) => {
  return Object.fromEntries(
    fs
      .readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => {
        return entry.isFile();
      })
      .map((entry) => {
        const file = path.join(entry.parentPath, entry.name);

        return [path.relative(root, file).split(path.sep).join('/'), fs.readFileSync(file, 'utf8')];
      })
  );
};
