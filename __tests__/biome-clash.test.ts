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
