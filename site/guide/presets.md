# Available presets

| Preset | Description |
|--------|-------------|
| `dabay6.configs.base` | JS/TS-agnostic rules (import order, unicorn, stylistic, perfectionist) |
| `dabay6.configs.typescript` | Extends `base` with typed TypeScript rules and the dabay6 custom rules |
| `dabay6.configs.react` | Extends `typescript` with React, jest-dom, and testing-library rules |
| `dabay6.configs.ink` | Extends `typescript` for [Ink](https://github.com/vadimdemedes/ink) (React for the terminal) — shared JSX rules, no HMR/DOM testing |
| `dabay6.configs.preact` | Extends `typescript` for [Preact](https://preactjs.com/) — shared JSX rules, DOM testing-library, fast-refresh hygiene |
| `dabay6.configs.tailwind` | Adds `eslint-plugin-tailwindcss` (opt-in; keep separate from React) |
| `dabay6.configs.zod` | Adds `eslint-plugin-zod` correctness rules; v4 preference/deprecation rules by default (`withZod({ version: 3 })` for Zod v3) |
| `dabay6.configs.html` | Opt-in: lints plain `.html` templates and `html` templates (htmx) — attribute order/formatting + fragment-safe HTML correctness |

Use `withReact({ componentLibrary: true })` to disable `react-refresh/only-export-components` for internal component library packages that are not direct HMR entry points.
