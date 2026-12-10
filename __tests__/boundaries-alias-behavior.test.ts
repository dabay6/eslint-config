import type { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { parser } from 'typescript-eslint';
import { describe, expect, test, vi } from 'vitest';

import { withArchitecture } from '@/architecture.ts';
import { withModularity } from '@/modularity.ts';
import { withTypescript } from '@/typescript.ts';
import { withVue } from '@/vue.ts';

import { expectDependencyViolation, lintBoundaries } from './test-utils.ts';

/** The resolver `extensions` list the guide gives for `.vue` imports written without the extension. */
const VUE_EXTENSIONS = ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.json', '.vue'];

const fixture = (name: string) => {
  return fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
};

/** `boundaries/*` messages for `relPath`, linted with `withTypescript` and `withArchitecture` and nothing else. */
const architectureErrors = async (name: string, relPath: string) => {
  const root = fixture(name);
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: root }),
    ...withArchitecture({ rootDir: root }),
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(root, overrideConfig, relPath);
};

/** `boundaries/*` messages for `relPath`, linted with `withTypescript` and `withModularity` and nothing else. */
const modularityErrors = async (relPath: string) => {
  const root = fixture('mod-alias');
  const overrideConfig = [
    ...withTypescript({ tsconfigRootDir: root }),
    ...withModularity({ rootDir: root }),
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(root, overrideConfig, relPath);
};

/** `boundaries/*` messages for `relPath` in the Vue fixture, with optional blocks after the factory. */
const vueErrors = async (relPath: string, after: unknown[] = []) => {
  const root = fixture('vue-arch');
  const overrideConfig = [
    ...withVue({ tsconfigRootDir: root }),
    ...withArchitecture({ rootDir: root }),
    ...after,
  ] as ESLint.Options['overrideConfig'];

  return lintBoundaries(root, overrideConfig, relPath);
};

describe('withArchitecture: aliased and extension-less imports', () => {
  test('allows an aliased import in an allowed direction', async () => {
    expect(await architectureErrors('arch-alias', 'src/hooks/use-count.ts')).toEqual([]);
  });

  test('reports a forbidden import written with the alias', async () => {
    expectDependencyViolation(await architectureErrors('arch-alias', 'src/store/bad-alias.store.ts'));
  });

  test('reports a forbidden import written with the alias and no extension', async () => {
    expectDependencyViolation(await architectureErrors('arch-alias', 'src/store/bad-alias-bare.store.ts'));
  });

  test('reports a forbidden relative import written with no extension', async () => {
    expectDependencyViolation(await architectureErrors('arch-alias', 'src/store/bad-relative-bare.store.ts'));
  });

  test('reports a forbidden aliased import when `paths` comes through `extends` from another folder', async () => {
    expect(await architectureErrors('arch-alias-extends', 'src/hooks/use-count.ts')).toEqual([]);
    expectDependencyViolation(await architectureErrors('arch-alias-extends', 'src/store/bad-alias.store.ts'));
  });

  // The root tsconfig of this layout (the one Vite generates) lists no files, so
  // `withTypescript`'s type-aware parser cannot lint it as it stands. A block that
  // sets only the parser stands in for the preset, as the spec allows.
  test('reports a forbidden aliased import when the root tsconfig holds only `references`', async () => {
    const root = fixture('arch-alias-references');
    const overrideConfig = [
      { files: ['**/*.ts'], languageOptions: { parser } },
      ...withArchitecture({ rootDir: root }),
    ] as ESLint.Options['overrideConfig'];

    expect(await lintBoundaries(root, overrideConfig, 'src/hooks/use-count.ts')).toEqual([]);
    expectDependencyViolation(await lintBoundaries(root, overrideConfig, 'src/store/bad-alias.store.ts'));
  });
});

describe('withModularity: aliased imports', () => {
  test('allows an aliased import of another module public root', async () => {
    expect(await modularityErrors('src/orders/orders.ts')).toEqual([]);
  });

  test('reports an aliased import of another module internals', async () => {
    expectDependencyViolation(await modularityErrors('src/orders/bad-alias.ts'));
  });

  test('reports a package.json `imports` alias into another module internals', async () => {
    expectDependencyViolation(await modularityErrors('src/orders/bad-hash.ts'));
  });
});

describe('a JavaScript project with only a jsconfig.json', () => {
  const root = fixture('arch-alias-js');
  const overrideConfig = withArchitecture({ rootDir: root }) as ESLint.Options['overrideConfig'];

  test('allows an aliased import in an allowed direction with the factory as the whole config', async () => {
    expect(await lintBoundaries(root, overrideConfig, 'src/hooks/use-count.js')).toEqual([]);
  });

  test('reports a forbidden aliased import with the factory as the whole config', async () => {
    expectDependencyViolation(await lintBoundaries(root, overrideConfig, 'src/store/bad-alias.store.js'));
  });
});

describe('the presets', () => {
  test('withTypescript and withVue write no import/resolver setting of their own', () => {
    const blocks = [
      ...withTypescript({ tsconfigRootDir: fixture('arch-alias') }),
      ...withVue({ tsconfigRootDir: fixture('vue-arch') }),
    ];

    expect(
      blocks.some((block) => {
        return block.settings?.['import/resolver'] !== undefined;
      })
    ).toBe(false);
  });
});

describe('withArchitecture after withVue', () => {
  test('still reports a forbidden relative import of a .vue file', async () => {
    expectDependencyViolation(await vueErrors('src/store/bad-relative-vue.store.ts'));
  });

  test('reports a forbidden aliased import of a .vue file', async () => {
    expectDependencyViolation(await vueErrors('src/store/bad-alias-vue.store.ts'));
  });

  test('reports a forbidden aliased import written inside a .vue file', async () => {
    expectDependencyViolation(await vueErrors('src/context/bad-alias.vue'));
  });

  test('checks a .vue import written with no extension only once `extensions` lists .vue', async () => {
    const extensionsBlock = {
      name: 'vue-arch/resolver-extensions',
      settings: { 'import/resolver': { typescript: { extensions: VUE_EXTENSIONS } } },
    };

    expect(await vueErrors('src/store/bad-alias-vue-bare.store.ts')).toEqual([]);
    expectDependencyViolation(await vueErrors('src/store/bad-alias-vue-bare.store.ts', [extensionsBlock]));
  });
});

describe('withArchitecture with a tsconfig under a folder whose name has a pattern character', () => {
  /**
   * `boundaries/*` messages for `relPath` in `glob-(v2)`, linted with the process's working
   * directory inside that folder, where the resolver would read a `project` path as a pattern.
   * No preset: a TypeScript preset needs a `tsconfig.json` at its root, and the resolver's
   * fallback would find one.
   */
  const globErrors = async (relPath: string) => {
    const root = fixture('glob-(v2)');
    const overrideConfig = [
      { files: ['**/*.ts'], languageOptions: { parser } },
      ...withArchitecture({ rootDir: root, tsconfigPath: 'tsconfig.app.json' }),
    ] as ESLint.Options['overrideConfig'];
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root);

    try {
      return await lintBoundaries(root, overrideConfig, relPath);
    } finally {
      cwd.mockRestore();
    }
  };

  test('allows an aliased import in an allowed direction', async () => {
    expect(await globErrors('src/hooks/use-count.ts')).toEqual([]);
  });

  test('reports a forbidden aliased import from inside the folder', async () => {
    expectDependencyViolation(await globErrors('src/store/bad-alias.store.ts'));
  });
});
