import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { afterAll, describe, it, expect } from 'vitest';

import rule from '@/rules/descriptive-generic-name.ts';

(RuleTester as unknown as Record<string, unknown>).afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
});

ruleTester.run('descriptive-generic-name', rule, {
  invalid: [
    { code: 'function f<T>() {}', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
    { code: 'class C<K> {}', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
    { code: 'type X<Foo> = Foo;', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
    { code: 'interface I<V> { value: V }', errors: [{ messageId: 'nonDescriptiveGeneric' }] },
  ],
  valid: [
    { code: 'function f<TData>() {}' },
    { code: 'type Box<TValue> = TValue[];' },
    { code: 'class C<TContext> {}' },
    { code: 'function f<T>() {}', options: [{ allow: ['T'] }] },
    { code: 'function f<Data>() {}', options: [{ pattern: '^[A-Z][A-Za-z]+$' }] },
  ],
});

describe('descriptive-generic-name invalid pattern error', () => {
  it('throws a clear error when pattern option is invalid regex', () => {
    expect(() =>
      rule.create({
        options: [{ pattern: '[invalid' }],
        report() {},
        sourceCode: {},
      } as never)
    ).toThrow(/descriptive-generic-name: invalid `pattern` option.*invalid/);
  });
});
