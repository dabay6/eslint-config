import type { WithTypescriptOptions } from './with-typescript-options.type.ts';

/** Options for {@link withVue}. */
export type WithVueOptions = WithTypescriptOptions & {
  /**
   * When true, relaxes `vue/multi-word-component-names`. Vue's own convention
   * reserves single-word names for built-ins, but router-view targets and
   * layout shells are routinely single-word in an app that owns its whole
   * component namespace.
   */
  allowSingleWordComponents?: boolean;
};
