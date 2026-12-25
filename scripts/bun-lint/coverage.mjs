/**
 * Checks that a sample set gives the linters enough to report for their agreement to mean something
 * (SAMPLE-4 and SAMPLE-5).
 */

/** How many of its own factory's rules an `own-rules` set has to break, or all of them when it adds fewer. */
const OWN_RULES_NEEDED = 3;

/**
 * The plugin a rule belongs to: the part of its name before the last slash, or `eslint` for a core rule.
 *
 * @param rule - The rule's full name.
 * @returns The plugin's name.
 */
export const pluginOf = (rule) => {
  return rule.includes('/') ? rule.slice(0, rule.lastIndexOf('/')) : 'eslint';
};

/** The plugins of `rules`, each once. */
const pluginsOf = (rules) => {
  return new Set(rules.map(pluginOf));
};

/**
 * What a sample set is missing, one line each.
 *
 * @param set - The set, from `SAMPLE_SETS`.
 * @param enabled - The rules the set's config turns on for its files.
 * @param reported - The rules ESLint reported in the set.
 * @param plain - The rules the `typescript` set's config turns on.
 * @returns What is missing, nothing when the set covers enough.
 */
export const gapsOf = (set, enabled, reported, plain) => {
  const own = enabled.filter((rule) => {
    return !plain.includes(rule);
  });
  const plainPlugins = pluginsOf(plain);
  const covered = pluginsOf(reported);
  const missing = [...pluginsOf(enabled)].filter((plugin) => {
    const needed = set.cover === 'every-plugin' || !plainPlugins.has(plugin);

    return needed && !covered.has(plugin);
  });
  const gaps = missing.map((plugin) => {
    return `no finding from the plugin ${plugin}`;
  });

  if (set.cover === 'own-rules') {
    const broken = own.filter((rule) => {
      return reported.includes(rule);
    });
    const needed = Math.min(OWN_RULES_NEEDED, own.length);

    if (own.length === 0 || broken.length < needed) {
      gaps.push(`findings from ${broken.length} of its factory's own rules, needs ${Math.max(needed, 1)}`);
    }
  }

  return gaps;
};
