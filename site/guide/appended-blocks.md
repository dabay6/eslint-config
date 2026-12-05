# Appended blocks

Zero-config blocks you spread **after** a preset (flat-config is last-wins) to opt into a fixed adjustment without switching to the factory form. Each is also available as a named export (e.g. `import { disableUnsafe } from '@dabay6/eslint-config'`), and each has a factory-option equivalent for factory consumers.

| Block | Spread after a preset to… | Factory equivalent |
|-------|---------------------------|--------------------|
| `dabay6.configs.biomeCompat` | disable the `@stylistic/*` rules a formatter (Biome) owns | `formatter: 'biome'` |
| `dabay6.configs.disableUnsafe` | turn the `@typescript-eslint/no-unsafe-*` family off | `unsafe: false` |
| `dabay6.configs.relaxTests` | turn test-noisy rules (`id-length`, `no-unsafe-*`) off in test files | `testFiles: { off: [...] }` |

See [Per-consumer configuration](/guide/configuration) for the factory options and [Using a formatter (Biome)](/guide/biome) for `biomeCompat`. Every `dabay6.configs.*` getter returns a **fresh array** on each access, so spreading a block into multiple configs never risks cross-config mutation.
