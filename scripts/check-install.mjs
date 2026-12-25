/**
 * Installs the packed package in a project outside this repository, the way the README says, and fails
 * unless ESLint resolves that project's imports. Run it with `npm run check:install`, after `npm run
 * build`: it packs `dist` as it is, and needs the npm registry.
 *
 * The import and boundaries plugins look for the TypeScript import resolver from the project and from
 * their own folders, and npm can put it inside this package, where neither finds it. In this repository it
 * is always found, so only an installed copy shows whether the presets cope.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository's root. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The resolver the plugins have to find. */
const RESOLVER = 'eslint-import-resolver-typescript';

/** The project: its hook has an import that is fine, one that is forbidden and one of a file that is missing. */
const PROJECT = path.join(ROOT, '__tests__', 'fixtures', 'installed');

/** What the import and boundaries rules must report on the hook, and nothing else. */
const EXPECTED = ['3 boundaries/dependencies', '4 import-x/no-unresolved'];

/** Runs npm with `args` in `cwd` and returns what it prints. Its own script file needs no shell on Windows. */
const npm = (args, cwd) => {
  const cli = process.env.npm_execpath;

  assert.ok(cli, 'run this with `npm run check:install`');

  return execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
};

/** Copies the project to `root` and installs the packed package there, with this repository's ESLint and TypeScript. */
const install = (root) => {
  fs.cpSync(PROJECT, root, { recursive: true });
  fs.renameSync(path.join(root, 'sample.config.mjs'), path.join(root, 'eslint.config.mjs'));

  const { devDependencies } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const [{ filename }] = JSON.parse(npm(['pack', '--ignore-scripts', '--json', '--pack-destination', root], ROOT));
  const wanted = [
    `./${filename}`,
    `eslint@${devDependencies.eslint}`,
    `typescript@${devDependencies.typescript}`,
  ];

  npm(['install', '--save-dev', '--no-audit', '--no-fund', ...wanted], root);
};

/** Puts the resolver inside this package if npm didn't, so the check never passes only because npm lifted it out. */
const hideResolver = (root) => {
  const lifted = path.join(root, 'node_modules', RESOLVER);
  const inside = path.join(root, 'node_modules', '@dabay6', 'eslint-config', 'node_modules', RESOLVER);

  if (fs.existsSync(lifted)) {
    fs.mkdirSync(path.dirname(inside), { recursive: true });
    fs.renameSync(lifted, inside);
  }

  assert.ok(fs.existsSync(inside), `${RESOLVER} is not inside the installed package`);
};

/** The import and boundaries findings, and any failure to resolve, that ESLint reports in `root`. */
const findingsIn = async (root) => {
  const { ESLint } = createRequire(path.join(root, 'package.json'))('eslint');
  const results = await new ESLint({ cwd: root }).lintFiles(['src']);

  return results
    .flatMap((result) => {
      return result.messages;
    })
    .filter(({ fatal, message, ruleId }) => {
      return fatal === true || message.startsWith('Resolve error') || /^(?:boundaries|import-x)\//.test(ruleId ?? '');
    })
    .map(({ line, message, ruleId }) => {
      return message.startsWith('Resolve error') ? `${line} ${ruleId}: ${message}` : `${line} ${ruleId}`;
    })
    .sort();
};

/** The temporary folder the project is installed and linted in. */
const root = fs.mkdtempSync(path.join(fs.realpathSync(tmpdir()), 'eslint-config-install-'));

try {
  install(root);
  hideResolver(root);
  assert.deepEqual(await findingsIn(root), EXPECTED);
} finally {
  // Windows keeps the resolver's native file open until this process ends, and CI throws the folder away.
  if (process.platform !== 'win32') {
    fs.rmSync(root, { recursive: true });
  }
}

process.stdout.write('install check passed\n');
