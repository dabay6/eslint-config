import type { ConfigArray } from 'typescript-eslint';

import type { LayerSpec } from './types/layer-spec.type.ts';
import type { WithArchitectureOptions } from './types/with-architecture-options.type.ts';

import { boundariesBlock } from './boundaries-block.ts';

/** The standard dabay6 React-app layer graph (see the architectural-boundaries design). */
export const DABAY6_ARCHITECTURE_LAYERS: Record<string, LayerSpec> = {
  app: { canImport: ['feature', 'component', 'context', 'hooks', 'store', 'global'], path: 'app/**' },
  component: {
    canImport: ['component', 'context', 'hooks', 'store', 'global'],
    encapsulated: true,
    path: 'components/(*)/*',
  },
  context: { canImport: ['hooks', 'store', 'global'], path: 'context/**' },
  feature: {
    canImport: ['component', 'context', 'hooks', 'store', 'global'],
    encapsulated: true,
    path: 'features/(*)/*',
    siblings: true,
  },
  global: { canImport: ['global'], path: ['common/**', 'constants/**', 'types/**', 'utilities/**'] },
  hooks: { canImport: ['store', 'global'], path: 'hooks/**' },
  store: { canImport: ['global'], path: 'store/**' },
};

/**
 * Compile a friendly layer graph into eslint-plugin-boundaries `elements` +
 * `dependencies` rules (modern object-selector API). Internal — exercised through
 * {@link withArchitecture}.
 */
const buildGraph = (layers: Record<string, LayerSpec>, src: string) => {
  const prefix = (pattern: string) => {
    return `${src}/${pattern}`;
  };
  const elements: unknown[] = [];
  const rules: unknown[] = [];

  for (const [name, spec] of Object.entries(layers)) {
    const paths = Array.isArray(spec.path) ? spec.path : [spec.path];

    // Validate the invariants the generator relies on, so a misconfigured layer
    // fails loudly instead of silently producing wrong element/rule pairs.
    for (const pattern of paths) {
      const captureCount = (pattern.match(/\(\*\)/g) ?? []).length;
      const where = `layer "${name}" pattern "${pattern}"`;

      if (captureCount > 1) {
        throw new Error(
          `withArchitecture: ${where} has ${captureCount} capture groups; only one \`(*)\` is supported.`
        );
      }

      if ((spec.siblings || spec.encapsulated) && captureCount !== 1) {
        throw new Error(
          `withArchitecture: ${where} uses \`siblings\`/\`encapsulated\`, which require exactly one \`(*)\` capture.`
        );
      }

      if (spec.encapsulated && !pattern.endsWith('/*')) {
        throw new Error(`withArchitecture: ${where} is \`encapsulated\` but does not end with \`/*\`.`);
      }
    }

    const hasCapture = paths.some((pattern) => {
      return pattern.includes('(*)');
    });
    const toEntries = (spec.canImport ?? []).map((type) => {
      return { to: { type } };
    });

    elements.push({
      ...(hasCapture ? { capture: ['name'] } : {}),
      mode: 'file',
      pattern: paths.map(prefix),
      type: name,
    });

    const allow: unknown[] = [...toEntries];

    if (spec.siblings) {
      allow.push({ to: { captured: { name: '{{ from.captured.name }}' }, type: name } });
    }

    if (spec.encapsulated) {
      const internal = `${name}-internal`;
      const ownRef = `{{ from.captured.${name} }}`;

      elements.push({
        capture: [name, 'folder'],
        mode: 'file',
        pattern: paths.map((pattern) => {
          return prefix(pattern.replace(/\/\*$/, '/(*)/**'));
        }),
        type: internal,
      });
      allow.push({ to: { captured: { [name]: '{{ from.captured.name }}' }, type: internal } });
      rules.push({
        allow: [
          ...toEntries,
          { to: { captured: { name: ownRef }, type: name } },
          { to: { captured: { [name]: ownRef }, type: internal } },
        ],
        from: [{ type: internal }],
      });
    }

    rules.push({ allow, from: [{ type: name }] });
  }

  return { elements, rules };
};

/**
 * Enforce a layered architectural import graph for a React app, wrapping
 * eslint-plugin-boundaries. Spread after a preset:
 *
 *   export default [...withReact({ tsconfigRootDir: import.meta.dirname }),
 *                   ...withArchitecture({ rootDir: import.meta.dirname })];
 *
 * Imports are resolved with the TypeScript resolver, so aliased imports and
 * imports written without an extension are checked like any other. Imports of
 * files outside `rootDir` are not checked.
 *
 * @param options - Root dir, optional src root, layer graph (defaults to the standard graph), ignore patterns,
 * and the tsconfig the resolver follows.
 * @returns A typescript-eslint flat-config array.
 * @throws {Error} When a layer is misconfigured, `rootDir` is not a folder, `tsconfigPath` names no file, or the
 * resolver cannot load the tsconfig.
 */
export const withArchitecture = ({
  ignore = [],
  layers = DABAY6_ARCHITECTURE_LAYERS,
  rootDir,
  src = 'src',
  tsconfigPath,
}: WithArchitectureOptions): ConfigArray => {
  const { elements, rules } = buildGraph(layers, src);

  return boundariesBlock({
    elements,
    factory: 'withArchitecture',
    ignore,
    insideRootOnly: true,
    name: 'dabay6/architecture',
    rootDir,
    rules,
    tsconfigPath,
  });
};
