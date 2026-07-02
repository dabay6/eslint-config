import type { Rule } from 'eslint';

/** Shape of the first schema option for this rule. */
type RuleOption = { allow?: string[]; pattern?: string };

/** Minimal shape of a TSTypeParameter node at rule runtime. */
type TypeParamNode = { name?: { name?: string } };

const DEFAULT_PATTERN = '^T[A-Z][A-Za-z]+$';

/** Conventional descriptive names for common single-letter generics. */
const CONVENTIONAL: Record<string, string> = {
  E: 'TError',
  K: 'TKey',
  P: 'TProps',
  R: 'TResult',
  S: 'TState',
  T: 'TData',
  V: 'TValue',
};

const toPascalCase = (name: string) => `${name.charAt(0).toUpperCase()}${name.slice(1)}`;

/** Best-effort descriptive rename target for a flagged type-parameter name. */
const suggestName = (name: string): string => {
  if (name in CONVENTIONAL) {
    return CONVENTIONAL[name];
  }
  return name.startsWith('T') ? toPascalCase(name) : `T${toPascalCase(name)}`;
};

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

        const suggested = suggestName(name);
        const sourceCode = context.sourceCode;

        // Collect the declaration + every in-scope reference so the rename is
        // safe. A fix that renamed only the declaration would break compilation,
        // so withhold the suggestion when the variable can't be resolved.
        let scope = sourceCode.getScope(node);
        let variable: (typeof scope.variables)[number] | undefined;

        while (scope && !variable) {
          variable = scope.variables.find((v) => {
            return v.name === name;
          });
          scope = scope.upper;
        }

        const ranges = variable
          ? [
              ...variable.identifiers.map((id) => {
                return id.range;
              }),
              ...variable.references.map((ref) => {
                return ref.identifier.range;
              }),
            ]
          : [];

        context.report({
          data: { name },
          messageId: 'nonDescriptiveGeneric',
          node,
          ...(ranges.length > 0
            ? {
                suggest: [
                  {
                    data: { name, suggested },
                    fix(fixer) {
                      return ranges.map((range) => {
                        return fixer.replaceTextRange(range, suggested);
                      });
                    },
                    messageId: 'renameGeneric',
                  },
                ],
              }
            : {}),
        });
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
