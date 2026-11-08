// @ts-check
/**
 * Compile-time guard for the published declaration files (BLD-2a). It is
 * compiled by `npm run typecheck:dist`, never run. Each `@ts-expect-error`
 * fails the compile when its expected error disappears, which is how a type
 * that degraded to `any` or an index signature shows up.
 */
import dabay6 from '@dabay6/eslint-config';
import rulesOnly from '@dabay6/eslint-config/plugin';

/**
 * The `typescript` preset keeps its factory's precise return type (PLUG-3).
 *
 * @type {ReturnType<typeof import('@dabay6/eslint-config').withTypescript>}
 */
export const typescriptPreset = dabay6.configs.typescript;

/**
 * The `html` preset keeps its factory's precise return type (PLUG-3).
 *
 * @type {ReturnType<typeof import('@dabay6/eslint-config').withHtml>}
 */
export const htmlPreset = dabay6.configs.html;

/**
 * Not `any`: a precise preset type is not assignable to `number`.
 *
 * @type {number}
 */
// @ts-expect-error -- fails to compile only if configs.typescript degraded to any
export const presetIsNotAny = dabay6.configs.typescript;

/** No index signature: an unknown preset name is a compile error. */
// @ts-expect-error -- fails to compile only if configs gained an index signature
export const unknownPreset = dabay6.configs.notAPreset;

/**
 * `/plugin`'s `rules` is required: its type has no `undefined` (SUB-3).
 *
 * @type {NonNullable<import('eslint').ESLint.Plugin['rules']>}
 */
export const pluginRules = rulesOnly.rules;

/** `/plugin`'s type declares no `configs` (SUB-3). */
// @ts-expect-error -- fails to compile only if the rules-only type declares configs
export const pluginConfigs = rulesOnly.configs;
