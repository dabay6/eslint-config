import type { Rule } from 'eslint';

/** Shape of the first schema option for this rule. */
type RuleOption = { allow?: string[]; pattern?: string };

/** Minimal shape of a TSTypeParameter node at rule runtime. */
type TypeParamNode = { name?: { name?: string } };

const DEFAULT_PATTERN = '^T[A-Z][A-Za-z]+$';

/**
 * Type-parameter names must be descriptive PascalCase (conventionally
 * `T`-prefixed, e.g. `TData`, `TContext`) rather than bare single letters.
 * Descriptive generics naturally satisfy `id-length` (min 2), so no
 * generics-aware id-length variant is needed. Projects may exempt specific
 * names via `allow` or relax the shape via `pattern`.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const option = context.options[0] as RuleOption | undefined;
    const allow = new Set<string>(option?.allow ?? []);
    let pattern: RegExp;
    try {
      pattern = new RegExp(option?.pattern ?? DEFAULT_PATTERN);
    } catch (error) {
      throw new Error(
        `descriptive-generic-name: invalid \`pattern\` option ${JSON.stringify(option?.pattern)}: ${(error as Error).message}`
      );
    }

    return {
      TSTypeParameter(node: Rule.Node) {
        const name = (node as unknown as TypeParamNode).name?.name;

        if (typeof name !== 'string' || allow.has(name) || pattern.test(name)) {
          return;
        }
        context.report({ data: { name }, messageId: 'nonDescriptiveGeneric', node });
      },
    };
  },
  meta: {
    docs: {
      description:
        'Type parameter names must be descriptive (T-prefixed PascalCase), not single letters',
    },
    hasSuggestions: true,
    messages: {
      nonDescriptiveGeneric:
        "Type parameter `{{name}}` must be a descriptive PascalCase name (conventionally" +
        " T-prefixed, e.g. TData, TContext); rename it, or add it to this rule's allow option.",
      renameGeneric: 'Rename `{{name}}` to `{{suggested}}`.',
    },
    schema: [
      {
        additionalProperties: false,
        properties: {
          allow: { items: { type: 'string' }, type: 'array' },
          pattern: { type: 'string' },
        },
        type: 'object',
      },
    ],
    type: 'suggestion',
  },
};

export default rule;
