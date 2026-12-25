/** A debugger statement the comment hides. */
export const hidden = () => {
  // eslint-disable-next-line no-debugger -- the comment hides this finding
  debugger;
};

/** Nothing here for the comment to hide. */
export const nothing = () => {
  // eslint-disable-next-line no-debugger -- this comment hides nothing
  return 1;
};

/** A promise nobody waits for, hidden from a type-aware rule. */
export const floating = () => {
  // eslint-disable-next-line @typescript-eslint/no-floating-promises -- the comment hides this finding
  Promise.resolve(1);
};
