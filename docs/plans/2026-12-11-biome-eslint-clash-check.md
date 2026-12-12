# A check that Biome and eslint-config don't clash: implementation plan

**Goal:** A test in `npm test` that runs Biome with biome-config and ESLint with this package's factories over badly formatted sample files, fixing them in turn, and fails on any clash it doesn't record.

**Architecture:** A test helper, `__tests__/biome-clash-loop.ts`, runs the fix loop for one pairing: ESLint through its Node API in memory, Biome on copies in a temporary folder outside the repository with the preset file as `--config-path`, then both tools' reports on the result. `__tests__/biome-clash.test.ts` runs it for the TypeScript, React and Vue pairings over sample folders under `__tests__/fixtures/biome-clash-*`, keeps the clashes it finds in a list of recorded clashes, and guards that `formatter: 'biome'` still matters. The guide's Biome page says what is checked and lists the recorded clash.

**Spec:** docs/specs/2026-12-11-biome-eslint-clash-check-design.md

**Implements:** PAIR-1 to PAIR-5, PAIR-4a, LOOP-1 to LOOP-3, LOOP-2a, CLASH-1 to CLASH-3, KNOWN-1 to KNOWN-3, OUT-1, OUT-2

## Global constraints

- The check vouches for the installed versions only: `@biomejs/biome` 2.5.4 and `@dabay6/biome-config` 1.3.0 (`package.json`).
- Nothing the check runs writes to a file git tracks; Biome's copies live under the operating system's temporary folder and are removed when a run ends (LOOP-1).
- The fix loop stops after five rounds (LOOP-2).
- Every test, and the setup hook that runs a pairing's loop, finishes within 30 seconds, the suite's `testTimeout` (OUT-2).
- The factories are called with `formatter: 'biome'` and `tsconfigRootDir` set to the sample folder, and otherwise their defaults (PAIR-1).

## Decisions

- **Two ESLint instances per run, each reused across rounds** (my call). OUT-2 asks for one instance; ESLint's `lintText` with `fix: true` returns the messages left after fixing, not the ones it fixed, so LOOP-2a's reports on the texts a round started from need an instance without `fix`. Each is created once per run and reused, which is what OUT-2's cost concern is about.
- **Tools that undo each other within one round show as CLASH-2, not CLASH-1** (my call, following the spec's definition of settled). When Biome undoes ESLint's change and ESLint makes it again inside the same round, the round's text comes back the same, so the loop settles and Biome's report on the settled text names the clash (`biome:format`). The loop's own tests pin both paths: that case, and a rule that changes the text every round, which is CLASH-1.
- **The Vue set's suppression case is a `.ts` file in the Vue sample folder** (my call). PAIR-4 asks for the case in the Vue set; it runs through the Vue pairing's configs either way, and a `.ts` file keeps the `.vue` sample about the `<script>` block's formatting.
- **The React sample declares its own JSX types** in `src/typings/jsx.d.ts`, with `"jsx": "preserve"` (my call): no React types are installed, and without them every JSX expression is `any`, which `@typescript-eslint/no-unsafe-return` reports, a sample mistake rather than a clash.
- **`describe-page.ts` in the TypeScript set suppresses with an `eslint-disable` and `eslint-enable` pair** (my call): it proves the advice PAIR-4a has the guide give, since that sample comes out clean.
- **A recorded clash is matched by comparing all four fields exactly** (KNOWN-1), as JSON, so a rule or comment added to a recorded clash fails the pairing's test.
- **The two known clashes are recorded, not fixed** (PAIR-4a): a prototype run of this exact code on 2026-12-11 found, in both the TypeScript and Vue sets, `describe-label.ts` ending with `eslint:id-length` (CLASH-2) and its `eslint-disable-next-line` comment gone (CLASH-3), and no other clash in any pairing. The React pairing came out clean, and the run without `formatter: 'biome'` adds `@stylistic/max-len`.
- **The test helper lives in `__tests__/`** as `test-utils.ts` does, so it is linted as test code and needs no JSDoc by the project's rules; it carries JSDoc anyway, as `test-utils.ts` does. The three types it shares with the pairing tests each get their own `.type.ts` under `__tests__/types/` (`typescript-types`: an exported type has its own file), though the linter wouldn't require it in test code.

## Review focus

- **A sample file ESLint doesn't match.** A config with no `files` for an extension makes ESLint report the file as ignored; the helper counts that message (`eslint:parse`) toward CLASH-2, so it fails rather than passing silently. Pinned by every pairing's "has no clash it does not record" test, which would list it.
- **A leftover copy folder.** Pinned by the loop test "removes its copy folder and leaves the sample unchanged".
- **A Biome run that crashes or reports on its configuration.** Pinned by the `parseBiomeReport` tests; a Biome binary that can't start is not exercised by a test, and throws `setup error: Biome could not start`.
- **The guard in KNOWN-2 passing for the wrong reason.** It requires a `@stylistic/*` rule the pairing with the setting never reports; the prototype run found `@stylistic/max-len`.

### Task 1: The fix loop and the pairings' clash tests

**Implements:** PAIR-1 to PAIR-5, PAIR-4a, LOOP-1 to LOOP-3, LOOP-2a, CLASH-1 to CLASH-3, KNOWN-1, KNOWN-2, OUT-1, OUT-2

**Test:** `npx vitest run __tests__/biome-clash-loop.test.ts __tests__/biome-clash.test.ts`

**Files:**
- Create: `__tests__/biome-clash-loop.ts`, `__tests__/biome-clash-loop.test.ts`, `__tests__/biome-clash.test.ts`
- Create: `__tests__/types/clash.type.ts`, `__tests__/types/loop-result.type.ts`, `__tests__/types/pairing.type.ts`
- Create: the sample folders `__tests__/fixtures/biome-clash-loop/`, `biome-clash-ts/`, `biome-clash-react/`, `biome-clash-vue/`

**Interfaces:**
- Consumes: `withTypescript`, `withReact` and `withVue` (`src/`); `@dabay6/biome-config`'s `node`, `react` and `vue` presets and `@biomejs/biome`'s binary, resolved from `node_modules`; `@stylistic/eslint-plugin` in one loop test.
- Produces: `runFixLoop(pairing)`, `parseBiomeReport`, `lineDiff`, `suppressionLines` and `MAX_ROUNDS` in `__tests__/biome-clash-loop.ts`, and the `Clash`, `LoopResult` and `Pairing` types, each in its own `.type.ts` under `__tests__/types/`, for the two test files.

- [ ] **Step 1: Write the sample files and the failing tests**


```ts path=__tests__/fixtures/biome-clash-loop/src/greeting.ts
export const greeting = 'hello';
```

```ts path=__tests__/fixtures/biome-clash-react/src/types/user-card.props.ts
/** Props accepted by `UserCard`. */
export type UserCardProps = {
    /** The user's display name. */
    name: string
    /** Called when the card's button is pressed. */
    onSelect: () => void
};
```

```ts path=__tests__/fixtures/biome-clash-react/src/typings/jsx.d.ts
/** The JSX the sample component uses, declared here because the sample installs no React types. */
declare namespace JSX {
    /** What a JSX expression evaluates to. */
    type Element = { readonly kind: "element" };
    /** The HTML elements the sample uses, with any attributes. */
    type IntrinsicElements = Record<string, Record<string, unknown>>;
}
```

```tsx path=__tests__/fixtures/biome-clash-react/src/user-card.tsx
import type { UserCardProps } from './types/user-card.props.ts';
/**
 * Shows a user's name with a button that selects them.
 *
 * @param props - The card's props
 * @returns The card
 */
export const UserCard = ({ name, onSelect }: UserCardProps) => {
  return <section data-kind="card" className="user-card"><h2 title={ name } id="user-name" className='user-card__name'>{name}</h2><button type="button" onClick={onSelect} aria-label={`Select ${name} from the list of users`} className="user-card__button">Select</button></section>;
};
```

```json path=__tests__/fixtures/biome-clash-react/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "allowImportingTsExtensions": true,
    "jsx": "preserve",
    "noEmit": true
  },
  "include": ["src"]
}
```

```ts path=__tests__/fixtures/biome-clash-ts/src/describe-label.ts
/**
 * Describes a label as a query, the way a search page would.
 *
 * @param label - The label to describe
 * @returns The query's description
 */
export const describeLabel = (label: string): string => {
  // eslint-disable-next-line id-length -- the search page's own key
  const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'everything', highlight: true };
  return `${query.q} (page ${query.page} of results sorted by ${query.sort})`;
};
```

```ts path=__tests__/fixtures/biome-clash-ts/src/describe-page.ts
/**
 * Describes a page of results as a query, suppressing the short key around the whole statement.
 *
 * @param page - The page number
 * @returns The query's description
 */
export const describePage = (page: number): string => {
  /* eslint-disable id-length -- the search page's own key */
  const query = { q: 'all', page, size: 20, sort: 'name', direction: 'ascending', include: 'everything', highlight: true };
  /* eslint-enable id-length */
  return `${query.q} (page ${query.page})`;
};
```

```ts path=__tests__/fixtures/biome-clash-ts/src/format-total.ts
import { describeLabel } from "./describe-label.ts"
import {   sumValues} from './sum-values.ts';
/**
 * Formats a labelled total for display.
 *
 * @param values - The values to add up
 * @param label - The label shown before the total
 * @returns The label, the total and the count, in one line
 */
export const formatTotal = (values: number[], label: string): string => {
    const total = sumValues(values)
    return `${describeLabel(label)}: ${total.toFixed(2)} across ${values.length} values, which is long enough to wrap the line`
}
```

```ts path=__tests__/fixtures/biome-clash-ts/src/sum-values.ts
/**
 * Adds up a list of numbers.
 *
 * @param values - The numbers to add
 * @returns Their sum
 */
export const sumValues = (values: number[]) => { return values.reduce((sum, value) => { return sum + value }, 0) }
```

```json path=__tests__/fixtures/biome-clash-ts/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

```vue path=__tests__/fixtures/biome-clash-vue/src/app-label.vue
<script setup lang="ts">
import { describeLabel } from "./describe-label.ts"
import type { AppLabelProps } from './types/app-label.type.ts'
const props = defineProps<AppLabelProps>()
const text = `${describeLabel(props.label)} and some more words, so that the line runs long enough for Biome to wrap it`
</script>

<template>
  <p>{{ text }}</p>
</template>
```

```ts path=__tests__/fixtures/biome-clash-vue/src/describe-label.ts
/**
 * Describes a label as a query, the way a search page would.
 *
 * @param label - The label to describe
 * @returns The query's description
 */
export const describeLabel = (label: string): string => {
  // eslint-disable-next-line id-length -- the search page's own key
  const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'everything', highlight: true };
  return `${query.q} (page ${query.page} of results sorted by ${query.sort})`;
};
```

```ts path=__tests__/fixtures/biome-clash-vue/src/types/app-label.type.ts
/** Props accepted by `app-label.vue`. */
export type AppLabelProps = {
    /** The label to describe. */
    label: string
};
```

```json path=__tests__/fixtures/biome-clash-vue/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

```ts path=__tests__/types/clash.type.ts
/** One clash as the check records it: what LOOP-2a and CLASH-1 to CLASH-3 found on one file. */
export type Clash = {
  /** What a reader needs to see the clash: the diff, or each diagnostic with its line. */
  detail: string;
  file: string;
  /** The rules (`biome:<category>`, `eslint:<rule>`) or comments involved, sorted. */
  items: string[];
  kind: 'CLASH-1' | 'CLASH-2' | 'CLASH-3';
  pairing: string;
};
```

```ts path=__tests__/types/loop-result.type.ts
import type { Clash } from './clash.type.ts';

/** What one run of the fix loop over a pairing left. */
export type LoopResult = {
  afterFirstBiome: Map<string, string>;
  afterFirstEslint: Map<string, string>;
  clashes: Clash[];
  /** Every ESLint rule LOOP-2a reported, on the final texts and the last round's starting texts. */
  eslintRules: Set<string>;
  initial: Map<string, string>;
  rounds: number;
};
```

```ts path=__tests__/types/pairing.type.ts
import type { Linter } from 'eslint';

/** A pairing: one eslint-config factory's config with the biome-config preset that goes with it. */
export type Pairing = {
  config: Linter.Config[];
  files: string[];
  name: string;
  preset: 'node' | 'react' | 'vue';
  root: string;
};
```

```ts path=__tests__/biome-clash-loop.test.ts
import stylistic from '@stylistic/eslint-plugin';
import type { Linter, Rule } from 'eslint';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

import { lineDiff, MAX_ROUNDS, parseBiomeReport, runFixLoop, suppressionLines } from './biome-clash-loop.ts';

const LOOP_ROOT = fileURLToPath(new URL('./fixtures/biome-clash-loop', import.meta.url));

/** A Biome JSON report holding the given diagnostics. */
const reportOf = (diagnostics: unknown[]) => {
  return JSON.stringify({ diagnostics, summary: {} });
};

/** Every leftover copy folder of the loop's in the operating system's temporary folder. */
const leftoverCopies = () => {
  return fs.readdirSync(os.tmpdir()).filter((name) => {
    return name.startsWith('biome-clash-quotes-');
  });
};

describe('parseBiomeReport', () => {
  test('groups code diagnostics by file, with their line (LOOP-2a)', () => {
    const stdout = reportOf([
      { category: 'lint/style/useConst', location: { path: 'src/a.ts', start: { line: 3 } } },
      { category: 'format', location: { path: 'src/a.ts', start: { line: 0 } } },
      { category: 'parse', location: { path: 'src/b.ts', start: { line: 1 } } },
      { category: 'suppressions/unused', location: { path: 'src/b.ts', start: { line: 2 } } },
    ]);

    expect(parseBiomeReport(stdout, ['src/a.ts', 'src/b.ts'])).toEqual(
      new Map([
        ['src/a.ts', ['biome:lint/style/useConst line 3', 'biome:format line 0']],
        ['src/b.ts', ['biome:parse line 1', 'biome:suppressions/unused line 2']],
      ])
    );
  });

  test('is a setup error when the output is not a JSON report (LOOP-3)', () => {
    expect(() => {
      return parseBiomeReport('Biome crashed', ['src/a.ts']);
    }).toThrow(/^setup error: Biome printed no JSON report/);
  });

  test.each(['configuration', 'deserialize', 'internalError/fs'])(
    'is a setup error when a diagnostic is a %s one (LOOP-3)',
    (category) => {
      const stdout = reportOf([{ category, location: { path: 'src/a.ts' }, message: 'bad' }]);

      expect(() => {
        return parseBiomeReport(stdout, ['src/a.ts']);
      }).toThrow(`setup error: ${category}: bad`);
    }
  );

  test('is a setup error when a diagnostic names no file (LOOP-3)', () => {
    const stdout = reportOf([{ category: 'lint/style/useConst', location: {}, message: 'no file' }]);

    expect(() => {
      return parseBiomeReport(stdout, ['src/a.ts']);
    }).toThrow('setup error: lint/style/useConst: no file');
  });
});

describe('lineDiff', () => {
  test('lists each differing line, before and after, with its number (CLASH-1)', () => {
    expect(lineDiff('a\nconst x = \'y\';\nb', 'a\nconst x = "y";\nb')).toBe(
      '2 - const x = \'y\';\n2 + const x = "y";'
    );
  });
});

describe('suppressionLines', () => {
  test('finds eslint-disable, eslint-enable and biome-ignore comments, trimmed (CLASH-3)', () => {
    const text = [
      'const a = 1;',
      '  // eslint-disable-next-line id-length',
      '/* eslint-enable id-length */',
      '// biome-ignore lint/style/useConst: kept',
    ].join('\n');

    expect(suppressionLines(text)).toEqual([
      '// eslint-disable-next-line id-length',
      '/* eslint-enable id-length */',
      '// biome-ignore lint/style/useConst: kept',
    ]);
  });
});

/** A pairing over the loop's own sample, with `config` as its whole ESLint config. */
const loopPairing = (name: string, config: Linter.Config[]) => {
  return { config, files: ['src/greeting.ts'], name, preset: 'node' as const, root: LOOP_ROOT };
};

/** A rule whose fix adds a line every time it runs, so no number of rounds ever settles. */
const growRule: Rule.RuleModule = {
  create: (context) => {
    return {
      Program: (node) => {
        context.report({
          fix: (fixer) => {
            return fixer.insertTextAfter(node, '// grown\n');
          },
          message: 'grow',
          node,
        });
      },
    };
  },
  meta: { fixable: 'code', type: 'layout' },
};

describe('runFixLoop', () => {
  // Biome's preset writes single quotes and this config demands double ones. Within each round Biome
  // undoes ESLint and ESLint redoes it, so the round's text comes back the same: the loop settles, and
  // the clash shows in Biome's report on the settled text (CLASH-2).
  test('reports tools that undo each other within a round as a CLASH-2 (CLASH-2)', async () => {
    const result = await runFixLoop(
      loopPairing('quotes', [
        {
          files: ['**/*.ts'],
          plugins: { '@stylistic': stylistic },
          rules: { '@stylistic/quotes': ['error', 'double'] },
        },
      ])
    );

    expect(result.clashes).toEqual([
      {
        detail: 'biome:format line 0',
        file: 'src/greeting.ts',
        items: ['biome:format'],
        kind: 'CLASH-2',
        pairing: 'quotes',
      },
    ]);
  });

  test('stops at the round limit with a CLASH-1 that shows the diff and both reports (LOOP-2, CLASH-1)', async () => {
    const result = await runFixLoop(
      loopPairing('grow', [
        { files: ['**/*.ts'], plugins: { local: { rules: { grow: growRule } } }, rules: { 'local/grow': 'error' } },
      ])
    );

    expect(result.rounds).toBe(MAX_ROUNDS);
    expect(result.clashes).toEqual([
      {
        detail: expect.stringContaining('+ // grown') as string,
        file: 'src/greeting.ts',
        items: ['eslint:local/grow'],
        kind: 'CLASH-1',
        pairing: 'grow',
      },
    ]);
  });

  test('removes its copy folder and leaves the sample unchanged (LOOP-1)', async () => {
    const before = fs.readFileSync(`${LOOP_ROOT}/src/greeting.ts`, 'utf8');

    await runFixLoop(loopPairing('quotes', []));

    expect(leftoverCopies()).toEqual([]);
    expect(fs.readFileSync(`${LOOP_ROOT}/src/greeting.ts`, 'utf8')).toBe(before);
  });
});
```

```ts path=__tests__/biome-clash.test.ts
import type { Linter } from 'eslint';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, test } from 'vitest';

import { withReact } from '@/react.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';

import type { Clash } from './types/clash.type.ts';
import type { LoopResult } from './types/loop-result.type.ts';
import type { Pairing } from './types/pairing.type.ts';

import { runFixLoop } from './biome-clash-loop.ts';

/** A clash this work found and kept, matched exactly on all four fields (KNOWN-1). */
type RecordedClash = Omit<Clash, 'detail'>;

/** How long one pairing's fix loop may take: the suite's per-test timeout (OUT-2). */
const LOOP_TIMEOUT = 30_000;

/** The absolute path of a pairing's sample folder. */
const sampleRoot = (name: string) => {
  return fileURLToPath(new URL(`./fixtures/biome-clash-${name}`, import.meta.url));
};

const TS_ROOT = sampleRoot('ts');
const REACT_ROOT = sampleRoot('react');
const VUE_ROOT = sampleRoot('vue');
const TS_FILES = ['src/describe-label.ts', 'src/describe-page.ts', 'src/format-total.ts', 'src/sum-values.ts'];

/** The three pairings (PAIR-1), each factory with `formatter: 'biome'` and its sample folder. */
const PAIRINGS: Pairing[] = [
  {
    config: withTypescript({ formatter: 'biome', tsconfigRootDir: TS_ROOT }) as Linter.Config[],
    files: TS_FILES,
    name: 'typescript',
    preset: 'node',
    root: TS_ROOT,
  },
  {
    config: withReact({ formatter: 'biome', tsconfigRootDir: REACT_ROOT }) as Linter.Config[],
    files: ['src/types/user-card.props.ts', 'src/typings/jsx.d.ts', 'src/user-card.tsx'],
    name: 'react',
    preset: 'react',
    root: REACT_ROOT,
  },
  {
    config: withVue({ formatter: 'biome', tsconfigRootDir: VUE_ROOT }) as Linter.Config[],
    files: ['src/app-label.vue', 'src/describe-label.ts', 'src/types/app-label.type.ts'],
    name: 'vue',
    preset: 'vue',
    root: VUE_ROOT,
  },
];

/** The TypeScript pairing without `formatter: 'biome'`, the guard that the setting still matters (KNOWN-2). */
const NO_FORMATTER: Pairing = {
  config: withTypescript({ tsconfigRootDir: TS_ROOT }) as Linter.Config[],
  files: TS_FILES,
  name: 'typescript-no-formatter',
  preset: 'node',
  root: TS_ROOT,
};

/** The comment in each `describe-label.ts` sample that Biome's re-wrapping strands (PAIR-4). */
const STRANDED_COMMENT = '// eslint-disable-next-line id-length -- the search page\'s own key';

/**
 * The clashes this work keeps (KNOWN-1). Each is PAIR-4's case, caused by neither config (PAIR-4a):
 * Biome wraps the long object, the `q` key moves below the `eslint-disable-next-line` comment, ESLint's
 * autofix deletes the comment as unused (`reportUnusedDisableDirectives`), and `id-length` reports the
 * key. Turning the directive report off would keep the comment, but the key would still be reported.
 * Fixing it takes a suppression that covers the statement however it wraps, as `describe-page.ts`
 * shows: an `eslint-disable` and `eslint-enable` pair around it.
 */
const RECORDED: RecordedClash[] = ['typescript', 'vue'].flatMap((pairing) => {
  return [
    { file: 'src/describe-label.ts', items: ['eslint:id-length'], kind: 'CLASH-2', pairing },
    { file: 'src/describe-label.ts', items: [STRANDED_COMMENT], kind: 'CLASH-3', pairing },
  ] satisfies RecordedClash[];
});

/** A clash without its detail, for matching against {@link RECORDED}. */
const keyOf = ({ file, items, kind, pairing }: Clash): RecordedClash => {
  return { file, items, kind, pairing };
};

/** Each pairing's one run of the fix loop, shared by every test that reads it (OUT-2). */
const runs = new Map<string, Promise<LoopResult>>();

/** The result of a pairing's fix loop, run the first time it is asked for. */
const resultOf = (pairing: Pairing) => {
  const run = runs.get(pairing.name) ?? runFixLoop(pairing);

  runs.set(pairing.name, run);

  return run;
};

/** Whether a found clash matches a recorded one exactly. */
const isRecorded = (clash: Clash) => {
  return RECORDED.some((record) => {
    return JSON.stringify(record) === JSON.stringify(keyOf(clash));
  });
};

describe.each(PAIRINGS)('the $name pairing', (pairing) => {
  let result: LoopResult;

  beforeAll(async () => {
    result = await resultOf(pairing);
  }, LOOP_TIMEOUT);

  test('gives both tools work (PAIR-5)', () => {
    for (const file of pairing.files) {
      expect(result.afterFirstBiome.get(file), `Biome left ${file} as it was`).not.toBe(result.initial.get(file));
    }

    expect(
      pairing.files.some((file) => {
        return result.afterFirstEslint.get(file) !== result.afterFirstBiome.get(file);
      }),
      'ESLint changed no file'
    ).toBe(true);
  });

  test('has no clash it does not record (CLASH-1 to CLASH-3)', () => {
    const unexpected = result.clashes
      .filter((clash) => {
        return !isRecorded(clash);
      })
      .map((clash) => {
        return `${clash.kind} in ${clash.file}: ${clash.items.join(', ')}\n${clash.detail}`;
      });

    expect(unexpected).toEqual([]);
  });

  const records = RECORDED.filter((record) => {
    return record.pairing === pairing.name;
  });

  test.each(records)('still has the recorded $kind in $file (KNOWN-1)', (record) => {
    expect(result.clashes.map(keyOf)).toContainEqual(record);
  });
});

describe('the TypeScript pairing without formatter: biome', () => {
  let withSetting: LoopResult;
  let without: LoopResult;

  beforeAll(async () => {
    withSetting = await resultOf(PAIRINGS[0]);
    without = await resultOf(NO_FORMATTER);
  }, LOOP_TIMEOUT);

  test('reports a @stylistic rule the pairing with the setting never reports (KNOWN-2)', () => {
    const added = [...without.eslintRules].filter((rule) => {
      return rule.startsWith('@stylistic/') && !withSetting.eslintRules.has(rule);
    });

    expect(added.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run the tests and see them fail**

```bash
npx vitest run __tests__/biome-clash-loop.test.ts __tests__/biome-clash.test.ts
```

Expected: both files fail to load, because `./biome-clash-loop.ts` doesn't exist yet.

- [ ] **Step 3: Write the fix loop**

```ts path=__tests__/biome-clash-loop.ts
import { ESLint } from 'eslint';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import type { Clash } from './types/clash.type.ts';
import type { LoopResult } from './types/loop-result.type.ts';
import type { Pairing } from './types/pairing.type.ts';

type BiomeDiagnostic = {
  category?: string;
  location?: { path?: string; start?: { line: number } };
  message?: string;
};

type BiomeReport = { diagnostics: BiomeDiagnostic[] };

type Report = { biome: Map<string, string[]>; eslint: Map<string, string[]> };

type Texts = Map<string, string>;

/** The most rounds the loop runs before a file still changing is a CLASH-1 (LOOP-2). */
export const MAX_ROUNDS = 5;

const require = createRequire(import.meta.url);
const BIOME_BIN = require.resolve('@biomejs/biome/bin/biome');
const SETUP_CATEGORIES = ['configuration', 'deserialize'];
const SUPPRESSION = /eslint-disable|eslint-enable|biome-ignore/;

/** Throw a setup error: something went wrong with the run itself, not with the code (LOOP-3). */
const setupError = (message: string): never => {
  throw new Error(`setup error: ${message}`);
};

/** Run Biome with Node, no shell, in `cwd` (LOOP-3). */
const runBiome = (cwd: string, args: string[]) => {
  const run = spawnSync(process.execPath, [BIOME_BIN, ...args], { cwd, encoding: 'utf8' });

  if (run.error) {
    setupError(`Biome could not start: ${run.error.message}`);
  }

  return run.stdout;
};

/** Write each text to its copy in `dir`. */
const writeCopies = (dir: string, texts: Texts) => {
  for (const [file, text] of texts) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  }
};

/** Read each copy in `dir` back. */
const readCopies = (dir: string, files: string[]): Texts => {
  return new Map(
    files.map((file) => {
      return [file, fs.readFileSync(path.join(dir, file), 'utf8')];
    })
  );
};

/**
 * Read Biome's JSON report into entries grouped by file, each `biome:<category> line <n>`. A report
 * that can't be read, or a diagnostic about the run rather than the code, is a setup error (LOOP-3).
 */
export const parseBiomeReport = (stdout: string, files: string[]) => {
  let report: BiomeReport;

  try {
    report = JSON.parse(stdout) as BiomeReport;
  } catch {
    return setupError(`Biome printed no JSON report: ${stdout.slice(0, 200)}`);
  }

  const byFile = new Map<string, string[]>(
    files.map((file) => {
      return [file, []];
    })
  );

  for (const diagnostic of report.diagnostics) {
    const category = diagnostic.category ?? '';
    const file = diagnostic.location?.path;

    if (file === undefined || SETUP_CATEGORIES.includes(category) || category.startsWith('internalError')) {
      setupError(`${category}: ${diagnostic.message ?? ''}`);
    }

    byFile.get(path.normalize(file!))?.push(`biome:${category} line ${diagnostic.location?.start?.line ?? 0}`);
  }

  return byFile;
};

/** Biome's report on the copies in `dir` (LOOP-2a). */
const biomeReport = (dir: string, presetFile: string, files: string[]) => {
  return parseBiomeReport(
    runBiome(dir, ['check', '--reporter=json', '--max-diagnostics=none', `--config-path=${presetFile}`, '.']),
    files
  );
};

/** ESLint's report on each text, each entry `eslint:<rule> line <n>` (LOOP-2a). */
const eslintReport = async (eslint: ESLint, root: string, texts: Texts) => {
  const byFile = new Map<string, string[]>();

  for (const [file, text] of texts) {
    const [result] = await eslint.lintText(text, { filePath: path.join(root, file) });

    byFile.set(
      file,
      result.messages.map((message) => {
        return `eslint:${message.ruleId ?? 'parse'} line ${message.line}`;
      })
    );
  }

  return byFile;
};

/** Both tools' reports on `texts` (LOOP-2a). */
const reportOn = async (pairing: Pairing, dir: string, presetFile: string, eslint: ESLint, texts: Texts) => {
  writeCopies(dir, texts);

  return {
    biome: biomeReport(dir, presetFile, pairing.files),
    eslint: await eslintReport(eslint, pairing.root, texts),
  } satisfies Report;
};

/** The rule names in report entries, without their lines, sorted and unique. */
const rulesOf = (entries: string[]) => {
  return [
    ...new Set(
      entries.map((entry) => {
        return entry.replace(/ line \d+$/, '');
      })
    ),
  ].sort();
};

/** The lines that differ between two texts, as `-` and `+` lines with their numbers (CLASH-1). */
export const lineDiff = (before: string, after: string) => {
  const oldLines = before.split('\n');
  const newLines = after.split('\n');
  const out: string[] = [];

  for (let i = 0; i < Math.max(oldLines.length, newLines.length); i++) {
    if (oldLines[i] !== newLines[i]) {
      out.push(`${i + 1} - ${oldLines[i] ?? ''}`, `${i + 1} + ${newLines[i] ?? ''}`);
    }
  }

  return out.join('\n');
};

/** The suppression comment lines in a text, trimmed (CLASH-3). */
export const suppressionLines = (text: string) => {
  return text
    .split('\n')
    .filter((line) => {
      return SUPPRESSION.test(line);
    })
    .map((line) => {
      return line.trim();
    });
};

/** One round: Biome on the copies, then ESLint on each file (LOOP-2). */
const round = async (dir: string, presetFile: string, fixer: ESLint, pairing: Pairing, texts: Texts) => {
  writeCopies(dir, texts);
  runBiome(dir, ['check', '--write', `--config-path=${presetFile}`, '.']);

  const afterBiome = readCopies(dir, pairing.files);
  const afterEslint: Texts = new Map();

  for (const [file, text] of afterBiome) {
    const [result] = await fixer.lintText(text, { filePath: path.join(pairing.root, file) });

    afterEslint.set(file, result.output ?? text);
  }

  return { afterBiome, afterEslint };
};

/**
 * Run the fix loop over a pairing's sample files and find its clashes (LOOP-1 to LOOP-3, CLASH-1 to
 * CLASH-3). ESLint works in memory; Biome works on copies in a new folder under the operating system's
 * temporary folder, removed when the run ends.
 */
export const runFixLoop = async (pairing: Pairing): Promise<LoopResult> => {
  const presetFile = require.resolve(`@dabay6/biome-config/${pairing.preset}`);
  const options = { cwd: pairing.root, overrideConfig: pairing.config, overrideConfigFile: true } as const;
  const fixer = new ESLint({ ...options, fix: true });
  const reporter = new ESLint(options);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `biome-clash-${pairing.name}-`));

  try {
    const initial: Texts = new Map(
      pairing.files.map((file) => {
        return [file, fs.readFileSync(path.join(pairing.root, file), 'utf8')];
      })
    );
    const first = await round(dir, presetFile, fixer, pairing, initial);
    let start = initial;
    let end = first.afterEslint;
    let rounds = 1;

    while (rounds < MAX_ROUNDS && [...end].some(([file, text]) => { return start.get(file) !== text; })) {
      start = end;
      end = (await round(dir, presetFile, fixer, pairing, start)).afterEslint;
      rounds++;
    }

    const unsettled = pairing.files.filter((file) => {
      return start.get(file) !== end.get(file);
    });
    const final = await reportOn(pairing, dir, presetFile, reporter, end);
    const lastStart = unsettled.length > 0 ? await reportOn(pairing, dir, presetFile, reporter, start) : undefined;
    const clashes: Clash[] = [];
    const eslintRules = new Set<string>();

    for (const report of [final, lastStart]) {
      for (const entries of report?.eslint.values() ?? []) {
        for (const rule of rulesOf(entries)) {
          eslintRules.add(rule.replace(/^eslint:/, ''));
        }
      }
    }

    for (const file of pairing.files) {
      if (unsettled.includes(file)) {
        clashes.push({
          detail: lineDiff(start.get(file)!, end.get(file)!),
          file,
          items: rulesOf([...lastStart!.biome.get(file)!, ...lastStart!.eslint.get(file)!]),
          kind: 'CLASH-1',
          pairing: pairing.name,
        });
      } else {
        const entries = [...final.biome.get(file)!, ...final.eslint.get(file)!];

        if (entries.length > 0) {
          clashes.push({
            detail: entries.join('\n'),
            file,
            items: rulesOf(entries),
            kind: 'CLASH-2',
            pairing: pairing.name,
          });
        }
      }

      const kept = suppressionLines(end.get(file)!);
      const lost = suppressionLines(initial.get(file)!).filter((comment) => {
        return !kept.includes(comment);
      });

      if (lost.length > 0) {
        clashes.push({ detail: lost.join('\n'), file, items: lost.sort(), kind: 'CLASH-3', pairing: pairing.name });
      }
    }

    return {
      afterFirstBiome: first.afterBiome,
      afterFirstEslint: first.afterEslint,
      clashes,
      eslintRules,
      initial,
      rounds,
    };
  } finally {
    fs.rmSync(dir, { force: true, recursive: true });
  }
};
```

- [ ] **Step 4: Run the tests and see them pass**

```bash
npx vitest run __tests__/biome-clash-loop.test.ts __tests__/biome-clash.test.ts
```

Expected: 22 tests pass, in about five seconds.

- [ ] **Step 5: Commit**

```bash
git add __tests__/biome-clash-loop.ts __tests__/biome-clash-loop.test.ts __tests__/biome-clash.test.ts __tests__/types __tests__/fixtures/biome-clash-*
git commit -m "test: check that biome and the presets don't clash"
```

Expected: one commit with the helper, its three type files, the two test files and the four sample folders.

### Task 2: The guide says what is checked and lists the known clash

**Implements:** KNOWN-3

**Test:** `grep -q '^## Known clashes' site/guide/biome.md`

**Files:**
- Modify: `site/guide/biome.md`

**Interfaces:**
- Consumes: the recorded clashes in `__tests__/biome-clash.test.ts` (Task 1).
- Produces: the guide's "What is checked" and "Known clashes" sections.

- [ ] **Step 1: Add the sections**

````md edit path=site/guide/biome.md
<<<<<<< find
For a Biome config to pair with this one, see
[`@dabay6/biome-config`](https://github.com/dabay6/biome-config).
=======
For a Biome config to pair with this one, see
[`@dabay6/biome-config`](https://github.com/dabay6/biome-config).

## What is checked

A test in this repository runs Biome with `@dabay6/biome-config` and ESLint with these presets over
badly formatted sample files, TypeScript (`node` preset), React (`react`) and the `<script>` block of
Vue files (`vue`), and fixes them in turn the way `biome check --write && eslint --fix` does. It fails
when the two never settle, when either still reports something once they have, or when a suppression
comment is lost. It checks the Biome and `@dabay6/biome-config` versions this repository's
`package.json` installs; Biome doesn't format HTML files or Vue templates unless its experimental HTML
formatter is on, so neither is covered.

## Known clashes

### A `eslint-disable-next-line` comment above code Biome re-wraps

When Biome wraps a long statement, the code the comment was for can move to a later line. The comment
then covers nothing, so `eslint --fix` deletes it as unused, and the error it hid comes back:

```ts
// eslint-disable-next-line id-length -- the search page's own key
const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'all', highlight: true };
```

No setting removes this: keeping the comment would still leave `q` uncovered once it moves. Suppress
around the statement instead, which still covers it however Biome wraps it:

```ts
/* eslint-disable id-length -- the search page's own key */
const query = { q: label.trim(), page: 1, size: 20, sort: 'name', direction: 'ascending', include: 'all', highlight: true };
/* eslint-enable id-length */
```
>>>>>>> replace
````

- [ ] **Step 2: Check it**

```bash
grep -q '^## Known clashes' site/guide/biome.md && npx cspell --no-progress site/guide/biome.md
```

Expected: exit 0, and cspell finds no issues.

- [ ] **Step 3: Commit**

```bash
git add site/guide/biome.md
git commit -m "docs: say what the biome clash check covers and its known clash"
```

Expected: one commit changing the guide.
