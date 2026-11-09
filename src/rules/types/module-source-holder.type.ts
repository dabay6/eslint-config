/**
 * The TypeScript nodes that hold a module specifier, which the estree types don't describe:
 * `TSExternalModuleReference` (in `import x = require('...')`) holds it in `expression`, and
 * `TSImportType` (an `import('...')` type) holds it in `source`.
 */
export type ModuleSourceHolder = { expression?: unknown; source?: unknown };
