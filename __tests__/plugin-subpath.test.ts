import { ESLint } from 'eslint';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import rulesOnly, { dabay6Plugin } from '@/plugin.ts';

const ROOT = fileURLToPath(new URL('./fixtures/ts', import.meta.url));

const PACKAGE_JSON = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  exports: Record<string, unknown>;
};

describe('/plugin subpath', () => {
  test('package.json exports ./plugin with types and default conditions', () => {
    expect(PACKAGE_JSON.exports['./plugin']).toEqual({
      default: './dist/plugin.js',
      types: './dist/plugin.d.ts',
    });
  });

  test('the /plugin entry default-exports the shared plugin', () => {
    expect(rulesOnly).toBe(dabay6Plugin);
    expect(Object.keys(rulesOnly.rules)).toContain('no-namespace');
  });

  test('registering only /plugin lints with a dabay6 rule', async () => {
    const eslint = new ESLint({
      cwd: ROOT,
      overrideConfig: [
        {
          files: ['**/*.js'],
          plugins: { dabay6: rulesOnly },
          rules: { 'dabay6/no-namespace': 'error' },
        },
      ],
      overrideConfigFile: true,
    });
    const [result] = await eslint.lintText('import * as path from "node:path";\n\nexport default path;\n', {
      filePath: 'src/sample.js',
    });

    expect(
      result.messages.map((message) => {
        return message.ruleId;
      })
    ).toContain('dabay6/no-namespace');
  });
});
