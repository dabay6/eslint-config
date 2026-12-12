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
