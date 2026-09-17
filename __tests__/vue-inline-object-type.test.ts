import type { ESLint, Linter } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { withVue } from '@/vue.ts';

import { lintFixture } from './test-utils.ts';

const ROOT = fileURLToPath(new URL('./fixtures/vue-app', import.meta.url));

const lint = async (relPath: string, overrides?: Linter.RulesRecord) => {
  return lintFixture(ROOT, withVue({ overrides, tsconfigRootDir: ROOT }) as ESLint.Options['overrideConfig'], relPath);
};

const inlineObjectMessages = (messages: Linter.LintMessage[]) => {
  return messages.filter((m) => {
    return m.ruleId === 'dabay6/no-inline-object-type';
  });
};

describe('withVue no-inline-object-type', () => {
  // The mutation this catches: leaving the rule unset for `**/*.vue`, which is what
  // withTypescript does -- its rules block is scoped to **/*.ts and friends, so an SFC
  // is the one place the convention is documented but unenforced. A `defineProps<{ … }>()`
  // literal is exactly the generic-argument shape the rule exists to catch, and it parses
  // fine through vue-eslint-parser; only the wiring was missing.
  test('flags an inline defineProps<{ … }>() literal in an SFC', async () => {
    const messages = await lint('src/app-table.vue');

    expect(inlineObjectMessages(messages).length).toBeGreaterThan(0);
  });

  test('leaves a defineProps<NamedType>() SFC alone', async () => {
    const messages = await lint('src/app-card.vue');

    expect(inlineObjectMessages(messages)).toEqual([]);
  });

  // A `defineProps<{ … }>()` literal reports as `inline`, and an `inline` report carries no
  // fix in any file -- its remedy is a whole new `.type.ts`, which an ESLint fixer cannot
  // create. The rule's only fixer is for `nested`, and that one hoists solely into a
  // `.type.ts` / `.props.ts` / `.schema.ts`, which an SFC is not. Both halves have to hold
  // for the guarantee this asserts: no autofix splices a declaration into `<script setup>`.
  test('reports without offering a fix in an SFC', async () => {
    const messages = await lint('src/app-table.vue');

    for (const message of inlineObjectMessages(messages)) {
      expect(message.fix).toBeUndefined();
    }
  });

  // Guards block ordering: the .vue rules block has to come before `dabay6/overrides`,
  // or a consumer could not turn the rule off for SFCs.
  test('a consumer override still wins over the SFC block', async () => {
    const messages = await lint('src/app-table.vue', { 'dabay6/no-inline-object-type': 'off' });

    expect(inlineObjectMessages(messages)).toEqual([]);
  });

  // vue9-1: withTypescript's `dabay6/tests` block turns this rule off for `testFileGlobs`,
  // but the SFC block lands after it and would re-enable it at `error` for every .vue --
  // silently defeating a consumer's `testFiles.globs` opt-out, with no error to explain why.
  // Stock TEST_GLOBS is `.{ts,tsx}`-only, so nothing catches this without an explicit .vue glob.
  test('honors a consumer testFiles.globs opt-out for SFCs', async () => {
    const cfg = withVue({
      testFiles: { globs: ['**/__tests__/**/*.vue'] },
      tsconfigRootDir: ROOT,
    }) as ESLint.Options['overrideConfig'];
    const messages = await lintFixture(ROOT, cfg, 'src/__tests__/app-stub.vue');

    expect(inlineObjectMessages(messages)).toEqual([]);
  });

  // The same SFC is still reported when the consumer has NOT widened the test globs --
  // otherwise the test above could pass by the rule being off everywhere.
  test('still flags an SFC under __tests__ when no test glob covers it', async () => {
    const messages = await lint('src/__tests__/app-stub.vue');

    expect(inlineObjectMessages(messages).length).toBeGreaterThan(0);
  });
});
