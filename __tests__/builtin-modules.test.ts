// cspell:ignore sqlte tset
import { ESLint } from 'eslint';
import { execFileSync } from 'node:child_process';
import { builtinModules, isBuiltin } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withBase } from '@/base.ts';
import { BUN_MODULES, listedModules } from '@/builtin-modules.ts';
import { withPreact } from '@/preact.ts';
import { withReact } from '@/react.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';
import { BUN } from '#scripts/bun-lint/linters.mjs';

/** The modules Node 22 has only with the `node:` prefix, which its `builtinModules` leaves out. */
const PREFIX_ONLY = ['node:sea', 'node:sqlite', 'node:test', 'node:test/reporters'];

const ROOT = fileURLToPath(new URL('./fixtures/bun-lint/typescript', import.meta.url));
const OPTIONS = { tsconfigRootDir: ROOT };

/** Evaluate `code`, a module, with Bun, and return what it printed as JSON. */
const onBun = (code: string) => {
  return JSON.parse(execFileSync(BUN, ['--eval', code], { encoding: 'utf8' })) as string[];
};

/** The modules `import-x/no-unresolved` reports, of `names`, when ESLint runs on Node with `config`. */
const unresolved = async (config: unknown[], file: string, names: string[]) => {
  // typescript-eslint infers a "single run" when CI is set, and then parses a file as it is on disk rather than
  // the text it is given. The imports are only in that text, so that inference is turned off.
  const overrideConfig = [
    ...config,
    { languageOptions: { parserOptions: { disallowAutomaticSingleRunInference: true } } },
  ];
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfig: overrideConfig as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const code = names.map((name) => { return `import '${name}';\n` }).join('');
  const [result] = await eslint.lintText(code, { filePath: path.join(ROOT, file) });

  return result.messages
    .filter((message) => { return message.ruleId === 'import-x/no-unresolved' })
    .map((message) => { return names[message.line - 1] });
};

describe('the module names listed for import-x', () => {
  test('are none on Node, where the resolvers ask Node itself (MOD-1)', () => {
    expect(listedModules(false, false)).toEqual([]);
    expect(withBase().some((block) => { return block.name === 'dabay6/builtin-modules' })).toBe(false);
  });

  test('are every built-in module of Node when the linter runs on Bun (MOD-1)', () => {
    const file = pathToFileURL(fileURLToPath(new URL('../src/builtin-modules.ts', import.meta.url))).href;
    const listed = onBun(
      `import { listedModules } from '${file}'; console.log(JSON.stringify(listedModules(false)));`
    );
    const prefixed = builtinModules
      .filter((name) => { return !name.startsWith('node:') })
      .map((name) => { return `node:${name}` });
    const missing = [...builtinModules, ...prefixed, ...PREFIX_ONLY].filter((name) => {
      return !listed.includes(name);
    });

    expect(PREFIX_ONLY.every((name) => { return isBuiltin(name) })).toBe(true);
    expect(missing).toEqual([]);
    expect(listed).not.toContain('ws');
    expect(listed).not.toContain('bun:test');
  });

  test('are every module of Bun itself with `bun: true` (MOD-2)', () => {
    const own = onBun(
      `import { builtinModules } from 'node:module';
      console.log(JSON.stringify(builtinModules.filter((name) => /^bun(:|$)/.test(name))));`
    );

    expect(listedModules(true, false)).toEqual(BUN_MODULES);
    expect([...BUN_MODULES].sort()).toEqual(own.sort());
  });
});

describe('import-x/no-unresolved under ESLint on Node', () => {
  const factories = [
    { factory: withBase, file: 'src/a.js', name: 'withBase' },
    { factory: withTypescript, file: 'src/comments.ts', name: 'withTypescript' },
    { factory: withReact, file: 'src/comments.ts', name: 'withReact' },
    { factory: withPreact, file: 'src/comments.ts', name: 'withPreact' },
    { factory: withVue, file: 'src/comments.ts', name: 'withVue' },
  ];

  test.each(factories)('$name accepts the modules of Bun only with `bun: true` (MOD-2)', async ({ factory, file }) => {
    expect(await unresolved(factory(OPTIONS), file, BUN_MODULES)).toEqual(BUN_MODULES);
    expect(await unresolved(factory({ ...OPTIONS, bun: true }), file, BUN_MODULES)).toEqual([]);
  });

  test.each(factories)('$name still reports a misspelled module (MOD-3)', async ({ factory, file }) => {
    const misspelled = ['node:sqlte', 'bun:tset'];

    expect(await unresolved(factory(OPTIONS), file, misspelled)).toEqual(misspelled);
    expect(await unresolved(factory({ ...OPTIONS, bun: true }), file, misspelled)).toEqual(misspelled);
  });

  test('accepts one more name the way the guide shows, and loses none (MOD-4)', async () => {
    const config = withTypescript({
      ...OPTIONS,
      bun: true,
      overrides: { 'import-x/no-unresolved': ['error', { ignore: ['^#', '^node:newer$'] }] },
    });
    const names = ['node:newer', 'node:sqlite', 'bun:test', '#internal', 'node:sqlte'];

    expect(await unresolved(config, 'src/comments.ts', names)).toEqual(['node:sqlte']);
  });
});
