# Exports

Everything the package exposes, beyond the `dabay6.configs.*` [presets](/guide/presets).

| Export | Kind | What it is |
|--------|------|------------|
| `default` | plugin | The `dabay6` plugin object: the custom rules plus the `configs` presets. It is the same object every preset registers, so adding it to `plugins` next to a preset is safe |
| `@dabay6/eslint-config/plugin` (default) | plugin | The same `dabay6` plugin, rules only; importing it does not load the presets. See [Using the rules without the presets](/guide/plugin) |
| `withBase` | factory | JS/TS-agnostic base config (import order, unicorn, stylistic, perfectionist) |
| `withTypescript` | factory | `withBase` + typed typescript-eslint rules + the dabay6 custom rules |
| `withReact` | factory | `withTypescript` + React, jest-dom, testing-library, and fast-refresh rules |
| `withInk` | factory | `withTypescript` + the shared JSX rules for Ink |
| `withPreact` | factory | `withTypescript` + Preact JSX, DOM testing-library, fast-refresh |
| `withHtml` | factory | Standalone: `.html` templates and `html` tagged templates (htmx) |
| `withTailwind` | factory | Standalone: `eslint-plugin-tailwindcss`; opt in only if you use Tailwind |
| `withZod` | factory | Standalone: `eslint-plugin-zod` correctness rules (`{ version: 3 }` for Zod v3) |
| `withArchitecture` | factory | Layered React-app boundary graph — see [Architectural boundaries](/guide/boundaries) |
| `withModularity` | factory | Plain-TS folder encapsulation graph |
| `withWorkspace` | factory | Monorepo cross-package boundary graph |
| `biomeCompat` | block | Pre-built array disabling the formatter-owned `@stylistic/*` rules |
| `disableUnsafe` | block | Pre-built array turning the `@typescript-eslint/no-unsafe-*` family off |
| `relaxTests` | block | Pre-built array turning test-noisy rules off, scoped to test files |
| `BIOME_OWNED_STYLISTIC_RULES` | constant | The `@stylistic/*` rule names Biome owns — the single source of truth behind `biomeCompat` and `formatter: 'biome'` |
| `NO_UNSAFE_RULES` | constant | The `@typescript-eslint/no-unsafe-*` rule names behind `disableUnsafe` and `unsafe: false` |
| `DABAY6_ARCHITECTURE_LAYERS` | constant | The default layer specs used by `withArchitecture` |

Types: `LayerSpec`, `NamedImportGroup`, and the option types for every factory —
`WithArchitectureOptions`, `WithBaseOptions`, `WithHtmlOptions`,
`WithInkOptions`, `WithModularityOptions`, `WithPreactOptions`,
`WithReactOptions`, `WithTypescriptOptions`, `WithWorkspaceOptions`,
`WithZodOptions`.
