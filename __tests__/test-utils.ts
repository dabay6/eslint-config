import { ESLint } from 'eslint';
import { expect } from 'vitest';

type ConfigBlock = { files?: unknown; name?: string; rules?: Record<string, unknown> };
type RuleTuple = ['error', Record<string, unknown>];

/**
 * Run ESLint over `relPath` (relative to `rootDir`) with the given flat
 * `overrideConfig` and return only the `boundaries/*` messages — the shared
 * harness for the architecture / modularity / characterization behavior tests.
 */
export const lintBoundaries = async (
  rootDir: string,
  overrideConfig: ESLint.Options['overrideConfig'],
  relPath: string
) => {
  const eslint = new ESLint({ cwd: rootDir, overrideConfig, overrideConfigFile: true });
  const [result] = await eslint.lintFiles([relPath]);

  return result.messages.filter((m) => {
    return String(m.ruleId).startsWith('boundaries/');
  });
};

/** Return the options object (element `[1]`) of the first block that defines `ruleName`. */
export const getRuleOptions = (cfg: ConfigBlock[], ruleName: string) => {
  const block = cfg.find((c) => {
    return c.rules?.[ruleName] !== undefined;
  });

  return (block!.rules![ruleName] as RuleTuple)[1];
};

/** Assert the formatter-owned stylistic rules (`indent`, `quotes`) are turned off somewhere in `cfg`. */
export const expectFormatterStylisticOff = (cfg: ConfigBlock[]) => {
  expect(
    cfg.some((c) => {
      return c.rules?.['@stylistic/indent'] === 'off';
    })
  ).toBe(true);
  expect(
    cfg.some((c) => {
      return c.rules?.['@stylistic/quotes'] === 'off';
    })
  ).toBe(true);
};

/** Assert the final block is a single `hsp/overrides` block carrying `ruleName: value`. */
export const expectFinalOverridesBlock = (cfg: ConfigBlock[], ruleName: string, value: unknown) => {
  expect(cfg.at(-1)!.name).toBe('hsp/overrides');
  expect(cfg.at(-1)!.rules![ruleName]).toBe(value);
  expect(
    cfg.filter((c) => {
      return c.name === 'hsp/overrides';
    })
  ).toHaveLength(1);
};
