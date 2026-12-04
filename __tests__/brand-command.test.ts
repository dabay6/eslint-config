import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

/** The brand command. */
const COMMAND = fileURLToPath(new URL('../scripts/brand.mjs', import.meta.url));

describe('the brand command', () => {
  test('passes its check when every built file matches its master', () => {
    const output = execFileSync(process.execPath, [COMMAND, '--check'], { encoding: 'utf8' });

    expect(output).toBe('check:brand: all 14 built files match their masters and recipes\n');
  });
});
