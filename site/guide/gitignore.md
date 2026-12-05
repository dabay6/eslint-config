# `gitignore` — skip what your `.gitignore` lists

New in v9. `withBase`, and every factory built on it, reads the `.gitignore` in `tsconfigRootDir` (by
default the working directory) and adds its patterns to the global ignores, as the `dabay6/gitignore`
block. The patterns match relative to the folder that holds the file, as git reads them, even when that
folder is above or below the folder that holds your `eslint.config.*` (the usual case in a monorepo).
Only that one file is read: nested `.gitignore` files and `.git/info/exclude` are not. A missing
`.gitignore` is skipped; one that exists but can't be read throws, with its path.

The block comes before the package's own ignore list (`enterprise/ignores`, which holds `dist`,
`coverage`, `node_modules`, `.git` and the rest), so a `!` line in your `.gitignore` can't bring back
anything that list ignores. A `!` line also can't bring back a file inside a folder the `.gitignore`
ignores as a whole (`build/`), as in git itself; use `gitignore: false` then.

To lint the files your `.gitignore` lists, turn it off:

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({ gitignore: false });
```

With a preset, append a global-ignores block with a `!` pattern for each file you want linted again
(here the `.gitignore` lists `*.gen.ts`):

```js
import dabay6 from '@dabay6/eslint-config';

export default [...dabay6.configs.typescript, { ignores: ['!src/api.gen.ts'] }];
```
