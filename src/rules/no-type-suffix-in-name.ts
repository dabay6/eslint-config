import type { Rule } from 'eslint';

import type { NamedDecl } from '@/rules/types/named-decl.type.ts';
import type { NoTypeSuffixRuleOption } from '@/rules/types/no-type-suffix-rule-option.type.ts';

/**
 * Type and interface names must not end with the redundant `Type` suffix
 * (rules/typescript.md §Naming — `Option` not `OptionType`). Projects may
 * exempt names where `Type` is integral (e.g. `MimeType`) via the `allow`
 * option in their own eslint config.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const option = context.options[0] as NoTypeSuffixRuleOption | undefined;
    const allow = new Set<string>(option?.allow ?? []);

    const visit = (node: Rule.Node) => {
      const name = (node as unknown as NamedDecl).id?.name;

      if (typeof name !== 'string' || !name.endsWith('Type') || allow.has(name)) {
        return;
      }
      context.report({ data: { name }, messageId: 'typeSuffix', node });
    };

    return {
      TSInterfaceDeclaration: visit,
      TSTypeAliasDeclaration: visit,
    };
  },
  meta: {
    docs: { description: 'Type and interface names must not end with the redundant Type suffix' },
    messages: {
      typeSuffix:
        'Type name `{{name}}` must not end with the redundant `Type` suffix; drop it,' +
        ' or exempt the name via the `allow` option if `Type` is integral.',
    },
    schema: [
      {
        additionalProperties: false,
        properties: { allow: { items: { type: 'string' }, type: 'array' } },
        type: 'object',
      },
    ],
    type: 'problem',
  },
};

export default rule;
