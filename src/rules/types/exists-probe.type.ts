/** A cached on-disk existence check, with the time it was taken so it can expire. */
export type ExistsProbe = {
  /** `Date.now()` when the probe ran. */
  checkedAt: number;
  /** Whether the candidate resolved to a real file. */
  found: boolean;
};
