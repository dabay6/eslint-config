# `internalPatterns` / `namedGroups` — import sorting

`perfectionist/sort-imports` classifies a specifier as `internal` when it
matches one of its `internalPattern` regexes. `withTypescript` derives those
automatically from your `tsconfig.json` `paths` keys, every directory directly
under `src/`, and `^#` (package.json subpath imports); `internalPatterns` adds
more on top.

`namedGroups` splits specific packages out of that pile into their own sorted
cluster. `position: 'leading'` puts the cluster above `builtin`/`external`
(where `react` belongs); `position: 'internal'` puts it below, and several
internal groups sort in the order you list them.

```js
import { withTypescript } from '@dabay6/eslint-config';

export default withTypescript({
  internalPatterns: ['^@acme/.+'],
  namedGroups: [
    { name: 'react', patterns: ['^react$', '^react-.+'], position: 'leading' },
    { name: 'dabay6', patterns: ['^@dabay6/.+'], position: 'internal' },
  ],
});
```
