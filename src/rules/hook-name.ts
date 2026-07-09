/** True when `name` follows the React hook naming convention (`useX…`). */
export const isHookName = (name: string | undefined): boolean => {
  return typeof name === 'string' && /^use[A-Z]/.test(name);
};
