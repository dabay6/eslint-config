# Design: Shared folder-rule factory (#54)

## Problem

`src/rules/schema-file-in-schemas-folder.ts` and
`src/rules/type-file-in-types-folder.ts` are near-clones. Both implement the same
scaffold — an `endsWith(extension)` early return, a `path.relative(context.cwd, filename)`
anchor, a `segments.includes(folder)` check, and a single `Program`-node report —
differing only in four values:

| Value       | type rule                              | schema rule                                |
| ----------- | -------------------------------------- | ------------------------------------------ |
| extension   | `.type.ts`                             | `.schema.ts`                               |
| folder      | `types`                                | `schemas`                                  |
| messageId   | `notInTypesFolder`                     | `notInSchemasFolder`                       |
| message     | "A `.type.ts` file must live under…"   | "A `.schema.ts` file must live under…"     |
| description | "A .type.ts file must live under a…"   | "A .schema.ts file must live under a…"     |

Fallow flagged this clone in PR #53 (advisory). A third such rule may follow, so a
shared factory is worth extracting now.

## Approach

Extract a `createFolderRule` factory that captures exactly the four-to-five varying
values and returns a fully-formed `Rule.RuleModule`. Refactor both existing rules
onto it.

### New files

`src/rules/types/folder-rule-option.type.ts` — the factory's option shape. The repo
dogfoods `dabay6.configs.typescript` on its own `src/`, so an inline object type in the
function signature would violate `no-inline-object-type`; the shape lives in a
`.type.ts` file under `types/`, matching the existing `descriptive-generic-rule-option.type.ts`
precedent.

```ts
/** Options for the shared folder-placement rule factory. */
export type FolderRuleOption = {
  extension: string;
  folder: string;
  messageId: string;
  message: string;
  description: string;
};
```

`src/rules/create-folder-rule.ts` — the factory. Body is the exact scaffold shared by
both rules today, parameterised on the option values:

```ts
import type { Rule } from 'eslint';
import path from 'node:path';

import type { FolderRuleOption } from './types/folder-rule-option.type.ts';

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
```

### Refactored rule files

Each rule file keeps its existing JSDoc header block (the folder-placement contract
documentation) and shrinks to a single factory call:

```ts
// type-file-in-types-folder.ts
export default createFolderRule({
  description: 'A .type.ts file must live under a types/ folder',
  extension: '.type.ts',
  folder: 'types',
  message:
    'A `.type.ts` file must live under a `types/` folder (any depth); move it into a `types/` directory.',
  messageId: 'notInTypesFolder',
});
```

`schema-file-in-schemas-folder.ts` is the mirror with the schema values.

### Registration

`plugin.ts` imports each rule module by name (no glob), so the non-rule
`create-folder-rule.ts` and the new `.type.ts` file need no registration and will not
be picked up as rules.

## Non-goals

- No change to rule behavior, messages, messageIds, or option schema.
- No generalisation beyond the two current rules (YAGNI); the factory takes only the
  values these rules actually vary.

## Verification

- Existing `__tests__/type-file-in-types-folder.test.ts` and
  `__tests__/schema-file-in-schemas-folder.test.ts` pass **unchanged** — this is the
  byte-identical-behavior guarantee.
- `npm run build` (tsup), `npm run typecheck`, `npm run lint`, `npm test` all green.
- Self-lint (`eslint .` against `dist/`) stays clean, confirming the new `.type.ts`
  and factory files satisfy the repo's own rules.
