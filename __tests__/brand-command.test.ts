import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

/** The brand command. */
const COMMAND = fileURLToPath(new URL('../scripts/brand.mjs', import.meta.url));

describe('the brand command', () => {
  test('passes its check, saying so, while no package is listed', () => {
    const output = execFileSync(process.execPath, [COMMAND, '--check'], { encoding: 'utf8' });

    expect(output).toBe('check:brand: no packages are listed in scripts/brand/packages.mjs yet\n');
  });
});
