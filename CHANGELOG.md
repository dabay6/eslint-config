# Changelog

## [10.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.8.2...eslint-config-v10.0.0) (2026-12-27)


### ⚠ BREAKING CHANGES

* withArchitecture and withModularity no longer check imports of files outside rootDir. When rootDir is the app's own root folder, as with import.meta.dirname in the app's config, every check inside the app stays. Three setups change. One config with a block for each of several apps, and no files on them, now checks only the last app: add files to what each factory returns, as in withArchitecture({ rootDir }).map((block) => ({ ...block, files: ['apps/web/**'] })). A rootDir that names a folder the app is not in now checks nothing: set it to the app's own root folder. A rootDir that is not a folder is now an error when the config is built.

### Bug Fixes

* limit withArchitecture and withModularity to imports inside rootDir ([87f4377](https://github.com/dabay6/eslint-config/commit/87f4377bfdf20e7db59091a9068538bf432a241d))

## [9.8.2](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.8.1...eslint-config-v9.8.2) (2026-12-26)


### Bug Fixes

* stop withHtml crashing after another preset ([277050c](https://github.com/dabay6/eslint-config/commit/277050c629c0b89f0543287eff656dc7317d3b9d))
* turn off deprecated core rules for HTML files ([d790b4c](https://github.com/dabay6/eslint-config/commit/d790b4c9ce12a246201ffd7f0a6e7b9d2c541d47))
* turn off Tailwind rules for HTML files ([ee2d74d](https://github.com/dabay6/eslint-config/commit/ee2d74dc9e57b41b8db9d19939ae29fe19819390))

## [9.8.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.8.0...eslint-config-v9.8.1) (2026-12-26)


### Bug Fixes

* find the import resolver wherever npm installs it ([6387329](https://github.com/dabay6/eslint-config/commit/638732907bcc9c1a6e79efb26d7ddf9125b81920))
* find the import resolver wherever npm installs it ([1e8b659](https://github.com/dabay6/eslint-config/commit/1e8b6591cb2cc0726c7417ee17793da5bd595d7c))

## [9.8.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.7.1...eslint-config-v9.8.0) (2026-12-25)


### Features

* support linting with bun lint ([dc4b466](https://github.com/dabay6/eslint-config/commit/dc4b466bc5df8614a88aa3b3c6668209d0b46c8c))

## [9.7.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.7.0...eslint-config-v9.7.1) (2026-12-12)


### Bug Fixes

* **test:** lint the clash loop's changed text as given, also in CI ([962470c](https://github.com/dabay6/eslint-config/commit/962470c294ea57dbcd7b149c28e5744649480095))

## [9.7.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.6.0...eslint-config-v9.7.0) (2026-12-11)


### Features

* rename enterprise/ignores and enterprise/base to the dabay6/ prefix ([f9be9d6](https://github.com/dabay6/eslint-config/commit/f9be9d659e29f3ba81ca3fb297a174dbe2f4135d))
* rename enterprise/ignores and enterprise/base to the dabay6/ prefix ([9604a3c](https://github.com/dabay6/eslint-config/commit/9604a3c303aab38d292b3174cb2a16c6359e922d))

## [9.6.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.5.3...eslint-config-v9.6.0) (2026-12-10)


### Features

* publish to npm under the MIT license ([44b3f45](https://github.com/dabay6/eslint-config/commit/44b3f4557641ce4d9b45fa50d3885f43326933e2))

## [9.5.3](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.5.2...eslint-config-v9.5.3) (2026-12-10)


### Bug Fixes

* resolve aliases in folders with special characters ([309fb63](https://github.com/dabay6/eslint-config/commit/309fb6368d52772783d1ee8e5e6117685d01643b))
* resolve aliases in folders with special characters ([24ffe3b](https://github.com/dabay6/eslint-config/commit/24ffe3bd0675a54a6c6cb264690433b52243bc9d))

## [9.5.2](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.5.1...eslint-config-v9.5.2) (2026-12-10)


### Bug Fixes

* resolve aliased imports in boundary checks ([8c56a74](https://github.com/dabay6/eslint-config/commit/8c56a74c9e3da7fcbb0fcd5b5f3a088eb8227dc8)), closes [#11](https://github.com/dabay6/eslint-config/issues/11)

## [9.5.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.5.0...eslint-config-v9.5.1) (2026-12-09)


### Bug Fixes

* **zod:** allow strict and loose object factories in the v4 layer ([1728365](https://github.com/dabay6/eslint-config/commit/17283658c67811251797ed7202e20f34dbba3ca2))
* **zod:** allow strict and loose object factories in the v4 layer ([f076cc1](https://github.com/dabay6/eslint-config/commit/f076cc136ef858991f1280df0f1b84128bb739ac)), closes [#25](https://github.com/dabay6/eslint-config/issues/25)

## [9.5.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.4.0...eslint-config-v9.5.0) (2026-12-05)


### Features

* **rules:** link each rule to its page on the documentation site ([818700c](https://github.com/dabay6/eslint-config/commit/818700c8c40b1ca3184c7381570a8326892b65da))


### Bug Fixes

* **site:** drop the stray dependency on the lint package ([8378504](https://github.com/dabay6/eslint-config/commit/83785048ccdc2fffb0616980de4934861906e386))

## [9.4.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.3.0...eslint-config-v9.4.0) (2026-12-05)


### Features

* **brand:** build biome-config's hero, social preview and spots ([6f72915](https://github.com/dabay6/eslint-config/commit/6f72915f81c8579eb5d29c1a528804592a4800bf))

## [9.3.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.2.0...eslint-config-v9.3.0) (2026-12-05)


### Features

* **brand:** build both packages' logos and draft illustration parts ([76373d5](https://github.com/dabay6/eslint-config/commit/76373d550c6b86bd63c13e770303ee69ab0d5b28))
* **brand:** build eslint-config's spots and the shared spot ([f527df7](https://github.com/dabay6/eslint-config/commit/f527df78dfcf3cf91c7a9ebe3e32acd283e54b40))
* **brand:** build eslint-config's spots and the shared spot ([462b759](https://github.com/dabay6/eslint-config/commit/462b7592283baf0f90cdcec680cfce3a4b690326))
* **brand:** check every color against the palette, and add copper and wood ([bbb4595](https://github.com/dabay6/eslint-config/commit/bbb4595961e7274533aca97d6815cafd8736f5cf))
* **brand:** compose illustrations from parts, starting with the hero and social preview ([a4d5979](https://github.com/dabay6/eslint-config/commit/a4d597932230a8c30124a0d04e3ab362d33102d2))
* **brand:** compose the hero and social preview from recipes ([c3556a5](https://github.com/dabay6/eslint-config/commit/c3556a5a385a3940c68bc07997297a416e286256))
* **brand:** draft illustration parts in Stitch and retire the variant script ([b3d3196](https://github.com/dabay6/eslint-config/commit/b3d3196068e35521fdeb4e8d9930a8c3ffb01f74))


### Bug Fixes

* **brand:** refuse a master's attribute however it is quoted or named ([1c7b19e](https://github.com/dabay6/eslint-config/commit/1c7b19e6690afaecb5f910c70a19140040777cb5))
* **brand:** refuse a master's path whose quotes never close ([1b89195](https://github.com/dabay6/eslint-config/commit/1b89195a86ce958b5e17ba86c5ace8dfdc88d352))
* **brand:** refuse a part's stray stroke and unknown roles ([3e006af](https://github.com/dabay6/eslint-config/commit/3e006afcd72f14fd6a5de13f607a06813c7a7d49))
* **brand:** refuse any text in a master's path the build cannot read as an attribute ([10b23f3](https://github.com/dabay6/eslint-config/commit/10b23f34a891bc62e415805c7870e7553f872340))

## [9.2.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.1.0...eslint-config-v9.2.0) (2026-11-10)


### Features

* **brand:** add the Stitch scripts and prompts for both packages ([946c0bb](https://github.com/dabay6/eslint-config/commit/946c0bb09f6b4aaed7ac1a9c4194f82eca763b49))
* **brand:** add the tooling to make the lint configs' brand ([001559b](https://github.com/dabay6/eslint-config/commit/001559b2c81002087fdcb3fde1bbf204698dca94))
* **brand:** build logo colorways and a favicon from a master ([61ea290](https://github.com/dabay6/eslint-config/commit/61ea290ff1875f1a0d43533df5ca1860ac6c89e1))


### Bug Fixes

* catch a JSON parse failure in the promote upload ([a950c71](https://github.com/dabay6/eslint-config/commit/a950c71d95c59c751a04e6f28e75673999204e88))

## [9.1.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v9.0.0...eslint-config-v9.1.0) (2026-11-09)


### Features

* type the overrides option with every bundled rule ([248df9e](https://github.com/dabay6/eslint-config/commit/248df9e587dfa775828603bd2d5acb1a29f8e6bf))

## [9.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v8.0.0...eslint-config-v9.0.0) (2026-11-09)


### ⚠ BREAKING CHANGES

* files that the project's root .gitignore lists are no longer linted, and ESLint 10.4 is now the minimum (the eslint peer range is ">=10.4 <11"). A file named on the command line that is now ignored gets ESLint's "file ignored" warning (fatal under --max-warnings 0), and a folder argument whose files are all now ignored is a fatal "all files matched are ignored" error. To lint those files again with a factory, pass gitignore: false: withTypescript({ gitignore: false }). With a preset, append a global-ignores block with a ! pattern for each file: [...dabay6.configs.typescript, { ignores: ['!src/api.gen.ts'] }].

### Features

* skip the files the project gitignore lists ([2c775c3](https://github.com/dabay6/eslint-config/commit/2c775c38cf4dbb65ca23a2c47eb1b178020b8418))

## [8.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.4.0...eslint-config-v8.0.0) (2026-11-09)


### ⚠ BREAKING CHANGES

* turn on the import-path rules in every preset
* every withBase preset (base, typescript, react, ink, preact and vue) now turns on dabay6/no-import-dist and dabay6/no-import-node-modules-by-path at error, in every JavaScript and TypeScript file it lints, test files included. Neither autofixes. To turn either off with a factory, pass overrides: withTypescript({ overrides: { 'dabay6/no-import-dist': 'off' } }). With a preset, append a block: [...dabay6.configs.typescript, { rules: { 'dabay6/no-import-dist': 'off' } }].

### Features

* add rules against importing from dist or node_modules by path ([d821f5e](https://github.com/dabay6/eslint-config/commit/d821f5e6e9ac60bb2d0cc4313fc7de177f48dc8c))
* turn on the import-path rules in every preset ([d821f5e](https://github.com/dabay6/eslint-config/commit/d821f5e6e9ac60bb2d0cc4313fc7de177f48dc8c))

## [7.4.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.3.0...eslint-config-v7.4.0) (2026-11-09)


### Features

* per-rule docs and doc links ([eb524d8](https://github.com/dabay6/eslint-config/commit/eb524d811474ddeedff5939bb96f357eea70448f))

## [7.3.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.2.0...eslint-config-v7.3.0) (2026-11-08)


### Features

* add a rules-only plugin subpath export ([efe7eaf](https://github.com/dabay6/eslint-config/commit/efe7eafb4b6615a292d4b22440aa4adc76771e63))
* share one dabay6 plugin object across exports ([e56d9f6](https://github.com/dabay6/eslint-config/commit/e56d9f6aa0f53f774eafeef7f098ececce524cc6))
* share one dabay6 plugin object and add a /plugin subpath export ([9b56f94](https://github.com/dabay6/eslint-config/commit/9b56f94ccf8ee17cc82e9a98fb93a88d43a9df22))


### Bug Fixes

* run the isolated plugin import from the package root ([f1887cf](https://github.com/dabay6/eslint-config/commit/f1887cf8351b15e06096064b4af0aa8b5cde3809))

## [7.2.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.1.1...eslint-config-v7.2.0) (2026-09-17)


### Features

* enforce no-inline-object-type in Vue SFCs ([a7a18c8](https://github.com/dabay6/eslint-config/commit/a7a18c8368225676abe370588d8980e1ef2d512b))
* enforce no-inline-object-type in Vue SFCs ([b16af2c](https://github.com/dabay6/eslint-config/commit/b16af2cfd8018767a7e53034ffd40179b94df475)), closes [#8](https://github.com/dabay6/eslint-config/issues/8)


### Bug Fixes

* honor testFiles.globs for SFCs in withVue ([cf2857c](https://github.com/dabay6/eslint-config/commit/cf2857c218b3c3bb15e2108e1b861e50510abc24))

## [7.1.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.1.0...eslint-config-v7.1.1) (2026-09-10)


### Bug Fixes

* give SFCs an import resolver of their own ([bee4d4c](https://github.com/dabay6/eslint-config/commit/bee4d4cbc7948c7c604f76c2705950b721dd6753))
* give SFCs an import resolver of their own ([12c33dc](https://github.com/dabay6/eslint-config/commit/12c33dc3d0744baf68e611fafa62a189a5d3a2ea))

## [7.1.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.0.2...eslint-config-v7.1.0) (2026-09-10)


### ⚠ BREAKING CHANGES

* catch up to upstream 7.0.2
* **rules:** add no-union-member-comment ([#73](https://github.com/dabay6/eslint-config/issues/73))
* **rules:** add prefer-relative-import and scope import-shape rules ([#69](https://github.com/dabay6/eslint-config/issues/69))
* **rules:** `no-inline-object-type` now reports object shapes nested inside type and interface bodies, and `one-type-per-type-file` now permits unlimited non-exported types per file.
* rule-coverage audit rules — require-jsdoc, naming-convention, +5 custom rules (v4) ([#45](https://github.com/dabay6/eslint-config/issues/45))
* dabay6-convention eslint rules v3 (inline-object-type, type-outside-file, no-relative-parent-import, tiered require-jsdoc) ([#23](https://github.com/dabay6/eslint-config/issues/23))
* peer bumped to eslint >=10; eslint-plugin-import replaced by eslint-plugin-import-x (rules re-prefixed to import-x/*); eslint-plugin-jest-dom rules removed pending its eslint 10 release.
* **config:** the jest-dom-tests-only config block is removed from withReact(); jest-dom rules are no longer enforced by this config.
* **config:** all import/* rule names are now import-x/* in the emitted config; consumers overriding those rules must update their rule names accordingly.
* **deps:** drop eslint 9 support; peer is now >=10 <11. eslint-plugin-import migrated to eslint-plugin-import-x (import-x/ prefix). eslint-plugin-jest-dom removed; jest-dom-tests-only config block dropped.

### Features

* add a withVue preset ([831d82b](https://github.com/dabay6/eslint-config/commit/831d82b2cf424543c64c9fd5ec5b3e9f3b7868e2))
* add biome-compat preset and formatter option (closes [#12](https://github.com/dabay6/eslint-config/issues/12)) ([363dbfa](https://github.com/dabay6/eslint-config/commit/363dbfa69d55383a1aef3833d2598c2e89e11733))
* add descriptive-generic-name rule (closes [#6](https://github.com/dabay6/eslint-config/issues/6)) ([545e63a](https://github.com/dabay6/eslint-config/commit/545e63ae332f26204dc1005c28af369e0efc43c7))
* add the no-namespace rule and tsconfig project overrides ([#44](https://github.com/dabay6/eslint-config/issues/44), [#31](https://github.com/dabay6/eslint-config/issues/31)) ([#47](https://github.com/dabay6/eslint-config/issues/47)) ([56c8cf5](https://github.com/dabay6/eslint-config/commit/56c8cf53e2c7669cab73d4d0ec7e831c229c854e))
* add the five deferred type-hygiene rules ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([8e73c6f](https://github.com/dabay6/eslint-config/commit/8e73c6f2101941b66c2f892b6fa1fc3b73abfd85))
* add withHtml preset for htmx/HTML linting ([#62](https://github.com/dabay6/eslint-config/issues/62)) ([d6122a1](https://github.com/dabay6/eslint-config/commit/d6122a1b739bfb83225c005f92612efd42c7ec72))
* add withWorkspace monorepo boundary factory ([#37](https://github.com/dabay6/eslint-config/issues/37)) ([#49](https://github.com/dabay6/eslint-config/issues/49)) ([3abd4ab](https://github.com/dabay6/eslint-config/commit/3abd4ab8f61d68f55c50ebff76953f5b01962ec7))
* assemble the plugin (rules + config-preset getters + factories) ([007f6d2](https://github.com/dabay6/eslint-config/commit/007f6d220a3be8a3d1570f6a11b6ad1bb1e4415c))
* catch up to upstream 7.0.2 ([96791a1](https://github.com/dabay6/eslint-config/commit/96791a133f45930b55861dfe54b50966219b953e))
* **config:** add biomeCompat rule list and off-block ([5612e50](https://github.com/dabay6/eslint-config/commit/5612e5036819e82926b59d269682d8cc32b079f6))
* **config:** add formatter:'biome' option to withBase ([32e3ba1](https://github.com/dabay6/eslint-config/commit/32e3ba1f70f666cf174cd6749453448d033266bb))
* **config:** architectural boundaries — withArchitecture + withModularity (Phase 1) ([#40](https://github.com/dabay6/eslint-config/issues/40)) ([cf4b986](https://github.com/dabay6/eslint-config/commit/cf4b986ad8f35a43e5e22a027ae1996a29a0768f))
* **config:** drop eslint-plugin-jest-dom (no eslint 10 support) ([0eb617e](https://github.com/dabay6/eslint-config/commit/0eb617e0617393def5cecb95d98b1f93a36d88db))
* **config:** enforce tier-1 stock convention rules ([#35](https://github.com/dabay6/eslint-config/issues/35)) ([5d86872](https://github.com/dabay6/eslint-config/commit/5d86872e773efe05db36a0843ded84f55ef8afd2))
* **config:** export biomeCompat and expose configs.biomeCompat ([1cf2346](https://github.com/dabay6/eslint-config/commit/1cf2346e1cec2a75a0f5d589d7a3d5d9e67a61e3))
* **config:** framework presets — withInk + withPreact (shared jsx-rules) ([#41](https://github.com/dabay6/eslint-config/issues/41)) ([e8db0a5](https://github.com/dabay6/eslint-config/commit/e8db0a53b39fee880962a37803847c1d358d1fa9))
* **config:** migrate eslint-plugin-import to eslint-plugin-import-x ([38d7cb6](https://github.com/dabay6/eslint-config/commit/38d7cb629fce530a7b0163a28c9acb1469a74472))
* **config:** per-consumer configurability — implement [#11](https://github.com/dabay6/eslint-config/issues/11) design ([#27](https://github.com/dabay6/eslint-config/issues/27)) ([5f7d860](https://github.com/dabay6/eslint-config/commit/5f7d860f76df8fd6bb79e57a20949820eb96a0e7))
* **config:** thread formatter option through withTypescript and withReact ([ea9693a](https://github.com/dabay6/eslint-config/commit/ea9693aa1fe0709aa20a6898d03c65770e682632))
* **config:** wire descriptive-generic-name into withTypescript at error ([bf065b6](https://github.com/dabay6/eslint-config/commit/bf065b6f5c286cf70902459b381c99e4ea74a27d))
* **config:** wire the five deferred rules at error ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([d8f7eb4](https://github.com/dabay6/eslint-config/commit/d8f7eb40bb99435e52346febd2eee7016f2fd951))
* **config:** withBase with caller-configurable import groups ([f1875c7](https://github.com/dabay6/eslint-config/commit/f1875c757be5ecc27b4d3c3293873255f52802dd))
* **config:** withReact (+ componentLibrary) and withTailwind ([c4b3657](https://github.com/dabay6/eslint-config/commit/c4b3657e64d74c8ad3f6d8da2665c33bb59e6ddb))
* **config:** withTypescript wires the convention rules at error ([7d69960](https://github.com/dabay6/eslint-config/commit/7d69960e4c8f7d9f17cc8ffca52cf61d75d5fa4f))
* **deps:** move to eslint 10 and bump plugins ([ada546a](https://github.com/dabay6/eslint-config/commit/ada546a6e264ac0957967fa536feabe814edee9f))
* dabay6-convention eslint rules v3 (inline-object-type, type-outside-file, no-relative-parent-import, tiered require-jsdoc) ([#23](https://github.com/dabay6/eslint-config/issues/23)) ([95f4e15](https://github.com/dabay6/eslint-config/commit/95f4e150e854bb4cec76f95b4d437d597fca81a2))
* port eslint-config to dabay6, and add a withVue preset ([3a83dc3](https://github.com/dabay6/eslint-config/commit/3a83dc362dfcc51150892058b16b825800b7f50a))
* rebrand to @dabay6/eslint-config ([3cfd3d7](https://github.com/dabay6/eslint-config/commit/3cfd3d78198c7e09afb302da98bc93511fe95230))
* rule-coverage audit rules — require-jsdoc, naming-convention, +5 custom rules (v4) ([#45](https://github.com/dabay6/eslint-config/issues/45)) ([e41b1ce](https://github.com/dabay6/eslint-config/commit/e41b1ceb910ce57b98a535a2ecccb2683b7614f4))
* **rules:** add descriptive-generic-name detection ([1284048](https://github.com/dabay6/eslint-config/commit/1284048a6913ced76d5946d25f4410f669643643))
* **rules:** add dts-in-typings ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([a6c5d2e](https://github.com/dabay6/eslint-config/commit/a6c5d2e704f678888ab996e7b6929efbedaefe5d))
* **rules:** add named-hook-return-type ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([bee3381](https://github.com/dabay6/eslint-config/commit/bee33812d47a3fa318a175308c5802d087870eb5))
* **rules:** add no-jsx-ternary ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([e4e11df](https://github.com/dabay6/eslint-config/commit/e4e11df64a37b42163d4671b28581c1fe135d656))
* **rules:** add no-type-suffix-in-name ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([5876dc6](https://github.com/dabay6/eslint-config/commit/5876dc660eea533675fde8424a472e14a10ecb6e))
* **rules:** add no-union-member-comment ([#73](https://github.com/dabay6/eslint-config/issues/73)) ([c56c5fc](https://github.com/dabay6/eslint-config/commit/c56c5fc905873b4ff6bf70171462465cc3dc86a3))
* **rules:** add prefer-relative-import and scope import-shape rules ([#69](https://github.com/dabay6/eslint-config/issues/69)) ([e3d82df](https://github.com/dabay6/eslint-config/commit/e3d82dfc8864c9ef3c49043a3a7407a6eb0a73de))
* **rules:** add rename suggestions to descriptive-generic-name ([35900c4](https://github.com/dabay6/eslint-config/commit/35900c4cada644ad7a576bf84a8f21d309a32b68))
* **rules:** add schema-one-per-file ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([2afa64a](https://github.com/dabay6/eslint-config/commit/2afa64a96c9ca9d9434e83e7b40545319bd3d6e8))
* **rules:** flag and autofix nested inline object types ([#67](https://github.com/dabay6/eslint-config/issues/67)) ([bca36ef](https://github.com/dabay6/eslint-config/commit/bca36ef4a00a08a18b1d83006587e99762ceeba9))
* **rules:** port the three type-hygiene rules to TypeScript ([7397cfe](https://github.com/dabay6/eslint-config/commit/7397cfe595926a69734b1fffb1ebe038ec0faa42))
* upgrade to eslint 10 ([998bae8](https://github.com/dabay6/eslint-config/commit/998bae868c006bd1d0a8bb89e3c6267bf71ac2df))
* withWorkspace tsconfigPath + wider deep-import globs ([#37](https://github.com/dabay6/eslint-config/issues/37)) ([#51](https://github.com/dabay6/eslint-config/issues/51)) ([6ad3699](https://github.com/dabay6/eslint-config/commit/6ad3699f7a079fc81e980ede73ebc4159843191d))
* Zod schema rules + opt-in eslint-plugin-zod adoption ([#53](https://github.com/dabay6/eslint-config/issues/53)) ([310796a](https://github.com/dabay6/eslint-config/commit/310796a49e49b851c9e920da90cdbd2ce942e090))


### Bug Fixes

* **biome-compat:** return a fresh array from configs.biomeCompat getter (copilot: PRRT_kwDOTJtZQM6OBoOF) ([ad0f928](https://github.com/dabay6/eslint-config/commit/ad0f92822b000a4f07a6216ab29305e8a7b47336))
* **ci:** repair the two failures the upstream merge exposed ([31aa353](https://github.com/dabay6/eslint-config/commit/31aa353aec51f3e4f7108818e4d136044e904d24))
* **commitlint:** strip breaking-change marker in header-length rule ([d78421f](https://github.com/dabay6/eslint-config/commit/d78421f85e3ea997fad4ebc5e42fc21b8385d947))
* **config:** anchor exact tsconfig path aliases as internal ([#81](https://github.com/dabay6/eslint-config/issues/81)) ([79fad95](https://github.com/dabay6/eslint-config/commit/79fad9599b33357acdba9ed3d81b8cdbea9d7723))
* **config:** scope the type-aware TS config to TS files ([d4bd204](https://github.com/dabay6/eslint-config/commit/d4bd204767f9a231a757cbf81a73dd8e020f8119))
* **config:** scope the type-aware TS config to TS files ([4f764b9](https://github.com/dabay6/eslint-config/commit/4f764b9203155cd08df3ac800014fabe6c69951b))
* **config:** sort biome-compat imports, exports, and object keys per perfectionist ([48c7108](https://github.com/dabay6/eslint-config/commit/48c7108583ed0eb6cb0cc6d8630daf81940169a1))
* **config:** use named import for import-x flatConfigs to clear lint warnings ([123df48](https://github.com/dabay6/eslint-config/commit/123df48ea35bb332671c911f8df29bcd13f02b82))
* give withVue an explicit return type so the built types resolve ([4c74270](https://github.com/dabay6/eslint-config/commit/4c74270b3f7261f138c2e91949939e2cbc7757f7))
* harden ci gate + resolve named-as-default-member warnings ([b1c8acf](https://github.com/dabay6/eslint-config/commit/b1c8acffb8b9394b9b08a8d5795ff62b7161e540))
* **package:** raise node engines floor to match cspell deps ([78827e5](https://github.com/dabay6/eslint-config/commit/78827e5b051b4af6086df7c11e0fc71e86cac3c4))
* read tsconfig.json as JSONC, not strict JSON ([ea5bb89](https://github.com/dabay6/eslint-config/commit/ea5bb891e8850fa96fbe8c08b30b49628ea3af75))
* read tsconfig.json as JSONC, not strict JSON ([c1019aa](https://github.com/dabay6/eslint-config/commit/c1019aabbd2f7094f0e03dcd7055b14229aede04))
* repair the two lint failures the namespace rename caused ([a8f3c57](https://github.com/dabay6/eslint-config/commit/a8f3c57b0369ca84913d7a10123dc973dda01388))
* **rules:** address Copilot review — report node, message wording, spec status ([2a14492](https://github.com/dabay6/eslint-config/commit/2a1449246ab9538e6f6d8fecee8cd823f0aa40dc))
* **rules:** give descriptive-generic-name a clear error on invalid pattern option ([1a0727f](https://github.com/dabay6/eslint-config/commit/1a0727f89895ea862aa7316cbcc405f1105b2a1d))
* **rules:** guard suggestName against non-conforming and no-op suggestions ([fb59058](https://github.com/dabay6/eslint-config/commit/fb5905826a79d729673af8730d8e0e060f5b335b))
* **rules:** require-jsdoc sees JSDoc past disable comments + exempts constructors ([#25](https://github.com/dabay6/eslint-config/issues/25)) ([e81b8a6](https://github.com/dabay6/eslint-config/commit/e81b8a675088392f5fd68a43977944e616215e3b))
* **rules:** resolve TypeScript and lint errors in descriptive-generic-name ([2a7f443](https://github.com/dabay6/eslint-config/commit/2a7f443f7476978b76388bba51462b6c325d2798))
* **rules:** treat .d.mts and .d.cts as declaration files ([#65](https://github.com/dabay6/eslint-config/issues/65)) ([0c91ae0](https://github.com/dabay6/eslint-config/commit/0c91ae0c7f87b2eb15f9d6f0577cf2a049b40207))
* **types:** annotate the published config return types ([#78](https://github.com/dabay6/eslint-config/issues/78)) ([8c85334](https://github.com/dabay6/eslint-config/commit/8c85334f9fdac70c99fddb1c480763982ae2a45f))


### Miscellaneous Chores

* release as 7.1.0, not 8.0.0 ([c50394c](https://github.com/dabay6/eslint-config/commit/c50394cb7ebea49876d67fe2e795bd1f109b6c9a))

## [7.0.2](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.0.1...eslint-config-v7.0.2) (2026-09-09)


### Bug Fixes

* **config:** anchor exact tsconfig path aliases as internal ([#81](https://github.com/dabay6/eslint-config/issues/81)) ([79fad95](https://github.com/dabay6/eslint-config/commit/79fad9599b33357acdba9ed3d81b8cdbea9d7723))

## [7.0.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v7.0.0...eslint-config-v7.0.1) (2026-09-01)


### Bug Fixes

* **types:** annotate the published config return types ([#78](https://github.com/dabay6/eslint-config/issues/78)) ([8c85334](https://github.com/dabay6/eslint-config/commit/8c85334f9fdac70c99fddb1c480763982ae2a45f))

## [7.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v6.0.0...eslint-config-v7.0.0) (2026-08-31)


### ⚠ BREAKING CHANGES

* **rules:** add no-union-member-comment ([#73](https://github.com/dabay6/eslint-config/issues/73))
* **config:** restore eslint-plugin-jest-dom ([#72](https://github.com/dabay6/eslint-config/issues/72))

### Features

* **rules:** add no-union-member-comment ([#73](https://github.com/dabay6/eslint-config/issues/73)) ([c56c5fc](https://github.com/dabay6/eslint-config/commit/c56c5fc905873b4ff6bf70171462465cc3dc86a3))
* **config:** restore eslint-plugin-jest-dom ([#72](https://github.com/dabay6/eslint-config/issues/72)) ([00ab8d0](https://github.com/dabay6/eslint-config/commit/00ab8d0eae63698e45b6d39b4393fe5af51109ef))

## [6.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v5.0.0...eslint-config-v6.0.0) (2026-08-28)


### ⚠ BREAKING CHANGES

* **rules:** add prefer-relative-import and scope import-shape rules ([#69](https://github.com/dabay6/eslint-config/issues/69))

### Features

* **rules:** add prefer-relative-import and scope import-shape rules ([#69](https://github.com/dabay6/eslint-config/issues/69)) ([e3d82df](https://github.com/dabay6/eslint-config/commit/e3d82dfc8864c9ef3c49043a3a7407a6eb0a73de))

## [5.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.5.1...eslint-config-v5.0.0) (2026-08-22)


### ⚠ BREAKING CHANGES

* **rules:** `no-inline-object-type` now reports object shapes nested inside type and interface bodies, and `one-type-per-type-file` now permits unlimited non-exported types per file.

### Features

* **rules:** flag and autofix nested inline object types ([#67](https://github.com/dabay6/eslint-config/issues/67)) ([bca36ef](https://github.com/dabay6/eslint-config/commit/bca36ef4a00a08a18b1d83006587e99762ceeba9))

## [4.5.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.5.0...eslint-config-v4.5.1) (2026-08-17)


### Bug Fixes

* **rules:** treat .d.mts and .d.cts as declaration files ([#65](https://github.com/dabay6/eslint-config/issues/65)) ([0c91ae0](https://github.com/dabay6/eslint-config/commit/0c91ae0c7f87b2eb15f9d6f0577cf2a049b40207))

## [4.5.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.4.0...eslint-config-v4.5.0) (2026-07-20)


### Features

* add withHtml preset for htmx/HTML linting ([#62](https://github.com/dabay6/eslint-config/issues/62)) ([d6122a1](https://github.com/dabay6/eslint-config/commit/d6122a1b739bfb83225c005f92612efd42c7ec72))

## [4.4.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.3.0...eslint-config-v4.4.0) (2026-07-15)


### Features

* Zod schema rules + opt-in eslint-plugin-zod adoption ([#53](https://github.com/dabay6/eslint-config/issues/53)) ([310796a](https://github.com/dabay6/eslint-config/commit/310796a49e49b851c9e920da90cdbd2ce942e090))

## [4.3.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.2.0...eslint-config-v4.3.0) (2026-07-10)


### Features

* withWorkspace tsconfigPath + wider deep-import globs ([#37](https://github.com/dabay6/eslint-config/issues/37)) ([#51](https://github.com/dabay6/eslint-config/issues/51)) ([6ad3699](https://github.com/dabay6/eslint-config/commit/6ad3699f7a079fc81e980ede73ebc4159843191d))

## [4.2.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.1.0...eslint-config-v4.2.0) (2026-07-10)


### Features

* add withWorkspace monorepo boundary factory ([#37](https://github.com/dabay6/eslint-config/issues/37)) ([#49](https://github.com/dabay6/eslint-config/issues/49)) ([3abd4ab](https://github.com/dabay6/eslint-config/commit/3abd4ab8f61d68f55c50ebff76953f5b01962ec7))

## [4.1.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v4.0.0...eslint-config-v4.1.0) (2026-07-09)


### Features

* add dabay6/no-namespace and tsconfig project overrides ([#44](https://github.com/dabay6/eslint-config/issues/44), [#31](https://github.com/dabay6/eslint-config/issues/31)) ([#47](https://github.com/dabay6/eslint-config/issues/47)) ([56c8cf5](https://github.com/dabay6/eslint-config/commit/56c8cf53e2c7669cab73d4d0ec7e831c229c854e))

## [4.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v3.4.0...eslint-config-v4.0.0) (2026-07-09)


### ⚠ BREAKING CHANGES

* rule-coverage audit rules — require-jsdoc, naming-convention, +5 custom rules (v4) ([#45](https://github.com/dabay6/eslint-config/issues/45))

### Features

* rule-coverage audit rules — require-jsdoc, naming-convention, +5 custom rules (v4) ([#45](https://github.com/dabay6/eslint-config/issues/45)) ([e41b1ce](https://github.com/dabay6/eslint-config/commit/e41b1ceb910ce57b98a535a2ecccb2683b7614f4))

## [3.4.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v3.3.0...eslint-config-v3.4.0) (2026-07-08)


### Features

* **config:** framework presets — withInk + withPreact (shared jsx-rules) ([#41](https://github.com/dabay6/eslint-config/issues/41)) ([e8db0a5](https://github.com/dabay6/eslint-config/commit/e8db0a53b39fee880962a37803847c1d358d1fa9))

## [3.3.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v3.2.0...eslint-config-v3.3.0) (2026-07-08)


### Features

* **config:** architectural boundaries — withArchitecture + withModularity (Phase 1) ([#40](https://github.com/dabay6/eslint-config/issues/40)) ([cf4b986](https://github.com/dabay6/eslint-config/commit/cf4b986ad8f35a43e5e22a027ae1996a29a0768f))

## [3.2.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v3.1.0...eslint-config-v3.2.0) (2026-07-07)


### Features

* **config:** enforce tier-1 stock convention rules ([#35](https://github.com/dabay6/eslint-config/issues/35)) ([5d86872](https://github.com/dabay6/eslint-config/commit/5d86872e773efe05db36a0843ded84f55ef8afd2))

## [3.1.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v3.0.1...eslint-config-v3.1.0) (2026-07-07)


### Features

* **config:** per-consumer configurability — implement [#11](https://github.com/dabay6/eslint-config/issues/11) design ([#27](https://github.com/dabay6/eslint-config/issues/27)) ([5f7d860](https://github.com/dabay6/eslint-config/commit/5f7d860f76df8fd6bb79e57a20949820eb96a0e7))

## [3.0.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v3.0.0...eslint-config-v3.0.1) (2026-07-06)


### Bug Fixes

* **rules:** require-jsdoc sees JSDoc past disable comments + exempts constructors ([#25](https://github.com/dabay6/eslint-config/issues/25)) ([e81b8a6](https://github.com/dabay6/eslint-config/commit/e81b8a675088392f5fd68a43977944e616215e3b))

## [3.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v2.0.0...eslint-config-v3.0.0) (2026-07-06)


### ⚠ BREAKING CHANGES

* dabay6-convention eslint rules v3 (inline-object-type, type-outside-file, no-relative-parent-import, tiered require-jsdoc) ([#23](https://github.com/dabay6/eslint-config/issues/23))

### Features

* dabay6-convention eslint rules v3 (inline-object-type, type-outside-file, no-relative-parent-import, tiered require-jsdoc) ([#23](https://github.com/dabay6/eslint-config/issues/23)) ([95f4e15](https://github.com/dabay6/eslint-config/commit/95f4e150e854bb4cec76f95b4d437d597fca81a2))

## [2.0.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v1.3.1...eslint-config-v2.0.0) (2026-07-04)


### ⚠ BREAKING CHANGES

* peer bumped to eslint >=10; eslint-plugin-import replaced by eslint-plugin-import-x (rules re-prefixed to import-x/*); eslint-plugin-jest-dom rules removed pending its eslint 10 release.

### Features

* upgrade to eslint 10 ([998bae8](https://github.com/dabay6/eslint-config/commit/998bae868c006bd1d0a8bb89e3c6267bf71ac2df))

## [1.3.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v1.3.0...eslint-config-v1.3.1) (2026-07-03)


### Bug Fixes

* **commitlint:** strip breaking-change marker in header-length rule ([d78421f](https://github.com/dabay6/eslint-config/commit/d78421f85e3ea997fad4ebc5e42fc21b8385d947))
* **package:** raise node engines floor to match cspell deps ([78827e5](https://github.com/dabay6/eslint-config/commit/78827e5b051b4af6086df7c11e0fc71e86cac3c4))

## [1.3.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v1.2.0...eslint-config-v1.3.0) (2026-07-02)


### Features

* add biome-compat preset and formatter option (closes [#12](https://github.com/dabay6/eslint-config/issues/12)) ([363dbfa](https://github.com/dabay6/eslint-config/commit/363dbfa69d55383a1aef3833d2598c2e89e11733))
* **config:** add biomeCompat rule list and off-block ([5612e50](https://github.com/dabay6/eslint-config/commit/5612e5036819e82926b59d269682d8cc32b079f6))
* **config:** add formatter:'biome' option to withBase ([32e3ba1](https://github.com/dabay6/eslint-config/commit/32e3ba1f70f666cf174cd6749453448d033266bb))
* **config:** export biomeCompat and expose configs.biomeCompat ([1cf2346](https://github.com/dabay6/eslint-config/commit/1cf2346e1cec2a75a0f5d589d7a3d5d9e67a61e3))
* **config:** thread formatter option through withTypescript and withReact ([ea9693a](https://github.com/dabay6/eslint-config/commit/ea9693aa1fe0709aa20a6898d03c65770e682632))


### Bug Fixes

* **biome-compat:** return a fresh array from configs.biomeCompat getter (copilot: PRRT_kwDOTJtZQM6OBoOF) ([ad0f928](https://github.com/dabay6/eslint-config/commit/ad0f92822b000a4f07a6216ab29305e8a7b47336))
* **config:** sort biome-compat imports, exports, and object keys per perfectionist ([48c7108](https://github.com/dabay6/eslint-config/commit/48c7108583ed0eb6cb0cc6d8630daf81940169a1))

## [1.2.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v1.1.1...eslint-config-v1.2.0) (2026-07-02)


### Features

* add descriptive-generic-name rule (closes [#6](https://github.com/dabay6/eslint-config/issues/6)) ([545e63a](https://github.com/dabay6/eslint-config/commit/545e63ae332f26204dc1005c28af369e0efc43c7))
* **config:** wire descriptive-generic-name into withTypescript at error ([bf065b6](https://github.com/dabay6/eslint-config/commit/bf065b6f5c286cf70902459b381c99e4ea74a27d))
* **rules:** add descriptive-generic-name detection ([1284048](https://github.com/dabay6/eslint-config/commit/1284048a6913ced76d5946d25f4410f669643643))
* **rules:** add rename suggestions to descriptive-generic-name ([35900c4](https://github.com/dabay6/eslint-config/commit/35900c4cada644ad7a576bf84a8f21d309a32b68))


### Bug Fixes

* **rules:** give descriptive-generic-name a clear error on invalid pattern option ([1a0727f](https://github.com/dabay6/eslint-config/commit/1a0727f89895ea862aa7316cbcc405f1105b2a1d))
* **rules:** guard suggestName against non-conforming and no-op suggestions ([fb59058](https://github.com/dabay6/eslint-config/commit/fb5905826a79d729673af8730d8e0e060f5b335b))
* **rules:** resolve TypeScript and lint errors in descriptive-generic-name ([2a7f443](https://github.com/dabay6/eslint-config/commit/2a7f443f7476978b76388bba51462b6c325d2798))

## [1.1.1](https://github.com/dabay6/eslint-config/compare/eslint-config-v1.1.0...eslint-config-v1.1.1) (2026-07-01)


### Bug Fixes

* **config:** scope the type-aware TS config to TS files ([d4bd204](https://github.com/dabay6/eslint-config/commit/d4bd204767f9a231a757cbf81a73dd8e020f8119))
* **config:** scope the type-aware TS config to TS files ([4f764b9](https://github.com/dabay6/eslint-config/commit/4f764b9203155cd08df3ac800014fabe6c69951b))

## [1.1.0](https://github.com/dabay6/eslint-config/compare/eslint-config-v1.0.0...eslint-config-v1.1.0) (2026-06-30)


### Features

* add the five deferred type-hygiene rules ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([8e73c6f](https://github.com/dabay6/eslint-config/commit/8e73c6f2101941b66c2f892b6fa1fc3b73abfd85))
* **config:** wire the five deferred rules at error ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([d8f7eb4](https://github.com/dabay6/eslint-config/commit/d8f7eb40bb99435e52346febd2eee7016f2fd951))
* **rules:** add dts-in-typings ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([a6c5d2e](https://github.com/dabay6/eslint-config/commit/a6c5d2e704f678888ab996e7b6929efbedaefe5d))
* **rules:** add named-hook-return-type ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([bee3381](https://github.com/dabay6/eslint-config/commit/bee33812d47a3fa318a175308c5802d087870eb5))
* **rules:** add no-jsx-ternary ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([e4e11df](https://github.com/dabay6/eslint-config/commit/e4e11df64a37b42163d4671b28581c1fe135d656))
* **rules:** add no-type-suffix-in-name ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([5876dc6](https://github.com/dabay6/eslint-config/commit/5876dc660eea533675fde8424a472e14a10ecb6e))
* **rules:** add schema-one-per-file ([#2](https://github.com/dabay6/eslint-config/issues/2)) ([2afa64a](https://github.com/dabay6/eslint-config/commit/2afa64a96c9ca9d9434e83e7b40545319bd3d6e8))


### Bug Fixes

* **rules:** address Copilot review — report node, message wording, spec status ([2a14492](https://github.com/dabay6/eslint-config/commit/2a1449246ab9538e6f6d8fecee8cd823f0aa40dc))

## 1.0.0 (2026-06-30)


### Features

* assemble the plugin (rules + config-preset getters + factories) ([007f6d2](https://github.com/dabay6/eslint-config/commit/007f6d220a3be8a3d1570f6a11b6ad1bb1e4415c))
* **config:** withBase with caller-configurable import groups ([f1875c7](https://github.com/dabay6/eslint-config/commit/f1875c757be5ecc27b4d3c3293873255f52802dd))
* **config:** withReact (+ componentLibrary) and withTailwind ([c4b3657](https://github.com/dabay6/eslint-config/commit/c4b3657e64d74c8ad3f6d8da2665c33bb59e6ddb))
* **config:** withTypescript wires the dabay6 rules at error ([7d69960](https://github.com/dabay6/eslint-config/commit/7d69960e4c8f7d9f17cc8ffca52cf61d75d5fa4f))
* **rules:** port the three dabay6 type-hygiene rules to TypeScript ([7397cfe](https://github.com/dabay6/eslint-config/commit/7397cfe595926a69734b1fffb1ebe038ec0faa42))


### Bug Fixes

* harden ci gate + resolve named-as-default-member warnings ([b1c8acf](https://github.com/dabay6/eslint-config/commit/b1c8acffb8b9394b9b08a8d5795ff62b7161e540))
