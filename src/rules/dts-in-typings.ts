import type { Rule } from 'eslint';

/**
 * Ambient declaration files (`.d.ts`) must live in a `typings/` directory
 * (rules/typescript.md §Global Type Declaration Files — `src/typings/`, not
 * `src/types/`). Reports once per misplaced file.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename.replace(/\\/g, '/');

    if (!filename.endsWith('.d.ts') || /(?:^|\/)typings\//.test(filename)) {
      return {};
    }

    return {
      Program(node) {
        context.report({ messageId: 'dtsLocation', node });
      },
    };
  },
  meta: {
    docs: { description: 'Ambient `.d.ts` files must live in a `typings/` directory' },
    messages: {
      dtsLocation: 'Ambient .d.ts files must live in a typings/ directory (e.g. src/typings/), not here.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
