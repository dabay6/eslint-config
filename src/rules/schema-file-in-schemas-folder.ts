import type { Rule } from 'eslint';
import path from 'node:path';

/**
 * A `*.schema.ts` file must live under a `schemas/` directory at any depth, so
 * grouping subfolders (e.g. `schemas/task/`, `core/schemas/`) are allowed.
 * `no-schema-outside-schema-file` enforces the `.schema.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
const rule: Rule.RuleModule = {
  create(context) {
    const filename = context.filename;

    if (!filename.endsWith('.schema.ts')) {
      return {};
    }

    // Anchor below the project root so a `schemas` directory ABOVE the checkout
    // cannot spuriously satisfy the rule.
    const relative = path.relative(context.cwd, filename);
    const segments = relative.split(/[/\\]/).slice(0, -1);
    const inSchemasFolder = segments.includes('schemas');

    return {
      Program(node) {
        if (!inSchemasFolder) {
          context.report({ messageId: 'notInSchemasFolder', node });
        }
      },
    };
  },
  meta: {
    docs: { description: 'A .schema.ts file must live under a schemas/ folder' },
    messages: {
      notInSchemasFolder:
        'A `.schema.ts` file must live under a `schemas/` folder (any depth); move it into a `schemas/` directory.',
    },
    schema: [],
    type: 'problem',
  },
};

export default rule;
