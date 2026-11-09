import type { Linter } from 'eslint';
import { describe, expectTypeOf, test } from 'vitest';

import type { RuleOptions } from '@/types/rule-options.generated.ts';
import type { RuleOverrides } from '@/types/rule-overrides.type.ts';
import type { WithBaseOptions } from '@/types/with-base-options.type.ts';
import type { WithHtmlOptions } from '@/types/with-html-options.type.ts';
import type { WithZodOptions } from '@/types/with-zod-options.type.ts';

describe('typed overrides (TYP-3, TYP-4)', () => {
  test('core, plugin and dabay6 rule names are keys of the generated types, so they autocomplete', () => {
    expectTypeOf<'id-length'>().toExtend<keyof RuleOptions>();
    expectTypeOf<'@typescript-eslint/no-explicit-any'>().toExtend<keyof RuleOptions>();
    expectTypeOf<'dabay6/no-namespace'>().toExtend<keyof RuleOptions>();
  });

  test('every overrides option takes the typed rules', () => {
    expectTypeOf<NonNullable<WithBaseOptions['overrides']>>().toEqualTypeOf<RuleOverrides>();
    expectTypeOf<NonNullable<WithHtmlOptions['overrides']>>().toEqualTypeOf<RuleOverrides>();
    expectTypeOf<NonNullable<WithZodOptions['overrides']>>().toEqualTypeOf<RuleOverrides>();
  });

  test('a known rule with options of the right shape is accepted', () => {
    const overrides: RuleOverrides = { 'dabay6/no-namespace': 'off', 'id-length': ['error', { min: 3 }] };

    expectTypeOf(overrides).toExtend<RuleOverrides>();
  });

  test('a known rule with options of the wrong shape is a type error', () => {
    // @ts-expect-error `min` takes a number
    const overrides: RuleOverrides = { 'id-length': ['error', { min: 'three' }] };

    expectTypeOf(overrides).toExtend<RuleOverrides>();
  });

  test('a rule the package does not bundle is accepted with any options', () => {
    const overrides: RuleOverrides = { 'other-plugin/some-rule': ['error', { anything: true }] };

    expectTypeOf(overrides).toExtend<RuleOverrides>();
  });

  test('a Linter.RulesRecord value is accepted, alone or spread, as it is today', () => {
    const recommended: Linter.RulesRecord = { 'other-plugin/a': 'error' };
    const alone: RuleOverrides = recommended;
    const spread: RuleOverrides = { ...recommended, 'id-length': 'off' };

    expectTypeOf(alone).toExtend<RuleOverrides>();
    expectTypeOf(spread).toExtend<RuleOverrides>();
  });
});
