import { describe, expect, it } from 'vitest';

import { withVue } from '@/vue.ts';

type SettingsBlock = { files?: string[]; settings?: Record<string, unknown> };

const resolverBlocks = (): SettingsBlock[] => {
  return (withVue() as unknown as SettingsBlock[]).filter((cfg) => {
    return cfg.settings?.['import-x/resolver'] !== undefined;
  });
};

describe('withVue import resolution', () => {
  // The mutation this catches: leaving SFCs to inherit withTypescript's resolver settings,
  // which are scoped to **/*.ts and friends and therefore never apply to a .vue file. The
  // symptom is not a crash but a wrong answer -- every `@/…` alias and every sibling
  // `./thing.vue` reports import-x/no-unresolved, which reads as "these imports are wrong"
  // rather than "no resolver was configured for this file type". Verified against a consumer Vue app:
  // 20 such errors before, 0 after.
  it('applies a resolver to .vue files, not only to TypeScript ones', () => {
    const vueBlock = resolverBlocks().find((cfg) => {
      return cfg.files?.includes('**/*.vue') === true;
    });

    expect(vueBlock).toBeDefined();
  });

  // Guards the half that a settings block alone does not cover: the resolver has to be willing
  // to consider the .vue extension, or `import AppInput from '@/components/app-input.vue'`
  // stays unresolved even once the settings apply.
  it('lets the resolver consider the .vue extension', () => {
    const vueBlock = resolverBlocks().find((cfg) => {
      return cfg.files?.includes('**/*.vue') === true;
    });
    const resolver = vueBlock?.settings?.['import-x/resolver'] as
      | { typescript?: { extensions?: string[] } }
      | undefined;

    expect(resolver?.typescript?.extensions).toContain('.vue');
  });
});
