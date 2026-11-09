import { createFolderRule } from './create-folder-rule.ts';

/**
 * A `*.type.ts` file must live under a `types/` directory at any depth, so
 * grouping subfolders (e.g. `types/math/`, `types/literals/`) are allowed.
 * `no-type-outside-type-file` enforces the `.type.ts` extension; this rule
 * enforces the folder placement. Reports once, on the `Program` node.
 */
export default createFolderRule({
  description: 'A `*.type.ts` file must live under a `types/` folder (any depth)',
  extension: '.type.ts',
  folder: 'types',
  message: 'A `.type.ts` file must live under a `types/` folder (any depth); move it into a `types/` directory.',
  messageId: 'notInTypesFolder',
});
