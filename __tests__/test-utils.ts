import { ESLint, type Linter } from 'eslint';
import { expect } from 'vitest';

type ConfigBlock = {
  files?: unknown;
  name?: string;
  rules?: Record<string, unknown>;
  settings?: Record<string, unknown>;
};
type ImportResolverSettings = { typescript: { project?: string } };
type RuleTuple = ['error', Record<string, unknown>];

/** The `customGroups` group names from a config's `perfectionist/sort-imports` block (import-hoisting assertions). */
export const getSortImportGroupNames = (cfg: ConfigBlock[]): string[] => {
  const block = cfg.find((c) => {
    return c.rules?.['perfectionist/sort-imports'];
  });
  const options = (block!.rules!['perfectionist/sort-imports'] as RuleTuple)[1];

  return (options.customGroups as Array<{ groupName: string }>).map((g) => {
    return g.groupName;
  });
};

/** Run ESLint over `relPath` (relative to `rootDir`) with `overrideConfig` and return all messages. */
export const lintFixture = async (
  rootDir: string,
  overrideConfig: ESLint.Options['overrideConfig'],
  relPath: string
) => {
  const eslint = new ESLint({ cwd: rootDir, overrideConfig, overrideConfigFile: true });
  const [result] = await eslint.lintFiles([relPath]);

  return result.messages;
};

/**
 * Run ESLint over `relPath` and return only the `boundaries/*` messages — the
 * shared harness for the architecture / modularity / characterization tests.
 */
export const lintBoundaries = async (
  rootDir: string,
  overrideConfig: ESLint.Options['overrideConfig'],
  relPath: string
) => {
  const messages = await lintFixture(rootDir, overrideConfig, relPath);

  return messages.filter((m) => {
    return String(m.ruleId).startsWith('boundaries/');
  });
};

/**
 * Assert `messages` holds a real `boundaries/dependencies` violation: at least
 * one message, every one from that rule, and none a resolver failure, which the
 * plugin reports under the same rule id as a message starting `Resolve error`.
 */
export const expectDependencyViolation = (messages: Linter.LintMessage[]) => {
  expect(messages.length).toBeGreaterThan(0);

  for (const message of messages) {
    expect(message.ruleId).toBe('boundaries/dependencies');
    expect(message.message).not.toMatch(/^Resolve error/);
  }
};

/** The tsconfig the `import/resolver` setting of the block named `name` points the TypeScript resolver at. */
export const resolverProjectOf = (cfg: ConfigBlock[], name: string) => {
  const block = cfg.find((c) => {
    return c.name === name;
  });

  return (block!.settings!['import/resolver'] as ImportResolverSettings).typescript.project;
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

/** Assert the final block is a single `dabay6/overrides` block carrying `ruleName: value`. */
export const expectFinalOverridesBlock = (cfg: ConfigBlock[], ruleName: string, value: unknown) => {
  expect(cfg.at(-1)!.name).toBe('dabay6/overrides');
  expect(cfg.at(-1)!.rules![ruleName]).toBe(value);
  expect(
    cfg.filter((c) => {
      return c.name === 'dabay6/overrides';
    })
  ).toHaveLength(1);
};
