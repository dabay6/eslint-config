import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { BUN, run } from '#scripts/bun-lint/linters.mjs';

/** Inside the repository, so the sample configs find ESLint's packages, and ignored by git. */
const COPIES = fileURLToPath(new URL('../.bun-lint', import.meta.url));

/** A type-aware rule that reads more of a type than Bun gives a JavaScript rule. */
const CONFIG = `import { ESLintUtils } from '@typescript-eslint/utils';
import { parser } from 'typescript-eslint';

const typed = {
  create(context) {
    const services = ESLintUtils.getParserServices(context);

    return {
      VariableDeclarator(node) {
        const type = services.program.getTypeChecker().typeToString(services.getTypeAtLocation(node.id));

        if (type === 'number') context.report({ message: 'a number', node });
      },
    };
  },
  meta: { schema: [], type: 'problem' },
};

export default [
  {
    files: ['**/*.ts'],
    languageOptions: { parser, parserOptions: { project: './tsconfig.json', tsconfigRootDir: import.meta.dirname } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    plugins: { local: { rules: { typed } } },
    rules: { 'local/typed': 'error', 'no-debugger': 'error' },
  },
];
`;

const NEEDED = '// eslint-disable-next-line local/typed -- hides a finding Bun cannot see';
const UNUSED = '// eslint-disable-next-line no-debugger -- hides nothing';

let root = '';

/** Write a file of the sample project. */
const write = (file: string, text: string) => {
  fs.writeFileSync(path.join(root, file), text);
};

beforeEach(() => {
  fs.mkdirSync(COPIES, { recursive: true });
  root = fs.mkdtempSync(path.join(COPIES, 'behavior-'));
});

afterEach(() => {
  fs.rmSync(root, { force: true, recursive: true });
});

describe('what the guide says Bun itself does (GUIDE-3, GUIDE-3c)', () => {
  test('bun lint runs the lint script of the project once, even when that calls bun lint', async () => {
    write('eslint.config.mjs', 'export default [{ rules: { "no-debugger": "error" } }];\n');
    write('a.js', 'debugger;\n');
    write('package.json', JSON.stringify({ private: true, scripts: { lint: 'echo SCRIPT-RAN && bun lint' } }));

    const env = { ...process.env, PATH: `${path.dirname(BUN)}${path.delimiter}${process.env.PATH ?? ''}` };
    const script = await run(BUN, ['lint'], root, env);
    const direct = await run(BUN, ['lint', '--no-script'], root, env);

    expect(script.stdout.match(/^SCRIPT-RAN/gm)).toHaveLength(1);
    expect(script.stdout).toContain('no-debugger');
    expect(direct.stdout).not.toContain('SCRIPT-RAN');
    expect(direct.stdout).toContain('no-debugger');
  });

  test('a rule Bun skips is named, and --fix keeps its comments', async () => {
    write('eslint.config.mjs', CONFIG);
    write('tsconfig.json', '{ "compilerOptions": { "strict": true, "types": [] }, "include": ["*.ts"] }');
    write('a.ts', `${NEEDED}\nexport const a: number = 1;\n${UNUSED}\nexport const b = 'x';\n`);

    const skipped = await run(BUN, ['lint', '--no-script', '--fix'], root);
    const allowed = await run(BUN, ['lint', '--no-script', '--allow-unsupported'], root);
    const text = fs.readFileSync(path.join(root, 'a.ts'), 'utf8');

    expect(skipped.code).toBe(2);
    expect(skipped.stderr).toContain('local/typed');
    expect(allowed.code).toBe(0);
    expect(text).toContain(NEEDED);
    expect(text).not.toContain(UNUSED);
  });
});
