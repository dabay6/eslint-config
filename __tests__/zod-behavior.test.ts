import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { withZod } from '@/zod.ts';

/** Lint one schema declaration with the default (v4) withZod config; return the ids of the rules it breaks. */
const lintSchema = async (schema: string) => {
  const eslint = new ESLint({
    overrideConfig: withZod() as ESLint.Options['overrideConfig'],
    overrideConfigFile: true,
  });
  const code = `import { z } from 'zod';\n\nexport const aSchema = ${schema};\n`;
  const [result] = await eslint.lintText(code, { filePath: 'a.schema.ts' });

  return result.messages.map((m) => { return m.ruleId });
};

describe('withZod object schema forms', () => {
  it('accepts z.object', async () => {
    expect(await lintSchema('z.object({ age: z.number() })')).toEqual([]);
  });

  it('accepts z.strictObject, the form prefer-strict-object asks for', async () => {
    expect(await lintSchema('z.strictObject({ age: z.number() })')).toEqual([]);
  });

  it('accepts z.looseObject, the form prefer-loose-object asks for', async () => {
    expect(await lintSchema('z.looseObject({ age: z.number() })')).toEqual([]);
  });

  it('still flags .strict() in favour of z.strictObject', async () => {
    expect(await lintSchema('z.object({ age: z.number() }).strict()')).toEqual(['zod/prefer-strict-object']);
  });

  it('still flags .passthrough() in favour of z.looseObject', async () => {
    expect(await lintSchema('z.object({ age: z.number() }).passthrough()')).toEqual(['zod/prefer-loose-object']);
  });
});
