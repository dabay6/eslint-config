import { createFolderRule } from './create-folder-rule.ts';

/**
 * A `*.schema.ts` file must live under a `schemas/` directory at any depth, so
 * grouping subfolders (e.g. `schemas/task/`, `core/schemas/`) are allowed.
 * `no-schema-outside-schema-file` enforces the `.schema.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
export default createFolderRule({
  description: 'A `*.schema.ts` file must live under a `schemas/` folder (any depth)',
  extension: '.schema.ts',
  folder: 'schemas',
  message: 'A `.schema.ts` file must live under a `schemas/` folder (any depth); move it into a `schemas/` directory.',
  messageId: 'notInSchemasFolder',
});
