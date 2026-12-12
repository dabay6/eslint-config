import type { Linter } from 'eslint';

/** A pairing: one eslint-config factory's config with the biome-config preset that goes with it. */
export type Pairing = {
  config: Linter.Config[];
  files: string[];
  name: string;
  preset: 'node' | 'react' | 'vue';
  root: string;
};
