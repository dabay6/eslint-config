import type { Rule } from 'eslint';
import path from 'node:path';

import type { FolderRuleOption } from './types/folder-rule-option.type.ts';

/**
 * Builds a rule that requires files ending in `extension` to live under a
 * `folder/` directory at any depth (grouping subfolders allowed). Matches
 * folder segments in the path relative to `context.cwd`; for files linted
 * from within the checkout this anchors the search below the checkout root,
 * but the relative path may still contain `..` segments if a linted file
 * lies outside `context.cwd`, so a same-named directory above the checkout
 * is not guaranteed to be excluded in that case. Reports once, on the
 * `Program` node.
 */
export function createFolderRule({
  description,
  extension,
  folder,
  message,
  messageId,
}: FolderRuleOption): Rule.RuleModule {
  return {
    create(context) {
      const filename = context.filename;

      if (!filename.endsWith(extension)) {
        return {};
      }

      const relative = path.relative(context.cwd, filename);
      const segments = relative.split(/[/\\]/).slice(0, -1);
      const inFolder = segments.includes(folder);

      return {
        Program(node) {
          if (!inFolder) {
            context.report({ messageId, node });
          }
        },
      };
    },
    meta: {
      docs: { description },
      messages: { [messageId]: message },
      schema: [],
      type: 'problem',
    },
  };
}
