import type { Rule } from 'eslint';
import path from 'node:path';

/**
 * A `*.type.ts` file must live under a `types/` directory at any depth, so
 * grouping subfolders (e.g. `types/math/`, `types/literals/`) are allowed.
 * `no-type-outside-type-file` enforces the `.type.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.type.ts')) {
      return {};
    }

    // Anchor below the project root so a `types` directory ABOVE the checkout
    // (e.g. a parent folder named `types`) cannot spuriously satisfy the rule.
    const relative = path.relative(context.cwd, filename);
    const segments = relative.split(/[/\\]/).slice(0, -1);
    const inTypesFolder = segments.includes('types');

    return {
      Program(node) {
        if (!inTypesFolder) {
          context.report({ messageId: 'notInTypesFolder', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'A .type.ts file must live under a types/ folder' },
    messages: {
      notInTypesFolder:
        'A `.type.ts` file must live under a `types/` folder (any depth); move it into a `types/` directory.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
