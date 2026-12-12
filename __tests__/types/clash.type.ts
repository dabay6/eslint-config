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
