import type { Rule } from 'eslint';

import type { DescriptiveGenericRuleOption } from './types/descriptive-generic-rule-option.type.ts';
import type { TypeParamNode } from './types/type-param-node.type.ts';

/** Default allowed generic-name pattern (T-prefixed PascalCase). */
const DEFAULT_PATTERN = '^T[A-Z][A-Za-z]+$';

/** Conventional descriptive names for common single-letter generics. */
const CONVENTIONAL = new Map<string, string>([
  ['E', 'TError'],
  ['K', 'TKey'],
  ['P', 'TProps'],
  ['R', 'TResult'],
  ['S', 'TState'],
  ['T', 'TData'],
  ['V', 'TValue'],
]);

/** Capitalises the first character of `name` and returns the result. */
const toPascalCase = (name: string): string => {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
};

/**
 * Best-effort descriptive rename target for a flagged type-parameter name.
 * Returns `null` when no conforming suggestion can be derived (e.g. a
 * single-letter name that is not in the conventional map, or a two-character
 * T-prefixed name whose result would still fail the default pattern).
 */
const suggestName = (name: string): null | string => {
  const conventional = CONVENTIONAL.get(name);

  if (conventional !== undefined) {
    return conventional;
  }

  if (name.startsWith('T') && name.length >= 3) {
    // e.g. Tfoo → TFoo, Tdata → TData
    return `T${name.charAt(1).toUpperCase()}${name.slice(2)}`;
  }

  if (!name.startsWith('T') && name.length >= 2) {
    // e.g. Foo → TFoo, bar → TBar
    return `T${toPascalCase(name)}`;
  }

  // Single-letter non-conventional (e.g. U, A) or two-char T-prefixed (e.g. Ta)
  // cannot produce a suggestion that satisfies the default pattern.
  return null;
};

/** Collect all source ranges for the declaration and in-scope references of a type-parameter variable. */
const collectRanges = (
  sourceCode: Rule.RuleContext['sourceCode'],
  node: Rule.Node,
  varName: string
): Array<[number, number]> => {
  let scope: ReturnType<typeof sourceCode.getScope> | null = sourceCode.getScope(node);
  let variable: (typeof scope.variables)[number] | undefined;

  while (scope && !variable) {
    variable = scope.variables.find((scopeVar) => {
      return scopeVar.name === varName;
    });
    scope = scope.upper;
  }

  if (!variable) {
    return [];
  }

  const ranges: Array<[number, number]> = [];

  for (const identifier of variable.identifiers) {
    if (identifier.range) {
      ranges.push(identifier.range);
    }
  }

  for (const ref of variable.references) {
    if (ref.identifier.range) {
      ranges.push(ref.identifier.range);
    }
  }

  return ranges;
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
    const option = context.options[0] as DescriptiveGenericRuleOption | undefined;
    const allow = new Set<string>(option?.allow ?? []);
    let pattern: RegExp;

    try {
      pattern = new RegExp(option?.pattern ?? DEFAULT_PATTERN);
    } catch (error) {
      const msg = (error as Error).message;

      throw new Error(
        `descriptive-generic-name: invalid \`pattern\` option ${JSON.stringify(option?.pattern)}: ${msg}`
      );
    }

    return {
      TSTypeParameter(node: Rule.Node) {
        const name = (node as unknown as TypeParamNode).name?.name;

        if (typeof name !== 'string' || allow.has(name) || pattern.test(name)) {
          return;
        }

        const suggested = suggestName(name);
        const ranges = collectRanges(context.sourceCode, node, name);
        const report: Parameters<typeof context.report>[0] = {
          data: { name },
          messageId: 'nonDescriptiveGeneric',
          node,
        };

        if (suggested !== null && ranges.length > 0) {
          report.suggest = [
            {
              data: { name, suggested },
              fix(fixer) {
                return ranges.map((range) => {
                  return fixer.replaceTextRange(range, suggested);
                });
              },
              messageId: 'renameGeneric',
            },
          ];
        }

        context.report(report);
      },
    };
  },
  meta: {
    docs: {
      description:
        'Type-parameter names must be descriptive PascalCase (conventionally `T`-prefixed, e.g. `TData`, ' +
        '`TContext`), not bare single letters',
    },
    hasSuggestions: true,
    messages: {
      nonDescriptiveGeneric:
        'Type parameter `{{name}}` must be a descriptive PascalCase name (conventionally' +
        ' T-prefixed, e.g. TData, TContext); rename it, or add it to the allow option.',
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
