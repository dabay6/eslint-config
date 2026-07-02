# Changelog

## [1.2.0](https://github.com/HSP-Direct-LLC/eslint-config/compare/eslint-config-v1.1.1...eslint-config-v1.2.0) (2026-07-02)


### Features

* add descriptive-generic-name rule (closes [#6](https://github.com/HSP-Direct-LLC/eslint-config/issues/6)) ([545e63a](https://github.com/HSP-Direct-LLC/eslint-config/commit/545e63ae332f26204dc1005c28af369e0efc43c7))
* **config:** wire descriptive-generic-name into withTypescript at error ([bf065b6](https://github.com/HSP-Direct-LLC/eslint-config/commit/bf065b6f5c286cf70902459b381c99e4ea74a27d))
* **rules:** add descriptive-generic-name detection ([1284048](https://github.com/HSP-Direct-LLC/eslint-config/commit/1284048a6913ced76d5946d25f4410f669643643))
* **rules:** add rename suggestions to descriptive-generic-name ([35900c4](https://github.com/HSP-Direct-LLC/eslint-config/commit/35900c4cada644ad7a576bf84a8f21d309a32b68))


### Bug Fixes

* **rules:** give descriptive-generic-name a clear error on invalid pattern option ([1a0727f](https://github.com/HSP-Direct-LLC/eslint-config/commit/1a0727f89895ea862aa7316cbcc405f1105b2a1d))
* **rules:** guard suggestName against non-conforming and no-op suggestions ([fb59058](https://github.com/HSP-Direct-LLC/eslint-config/commit/fb5905826a79d729673af8730d8e0e060f5b335b))
* **rules:** resolve TypeScript and lint errors in descriptive-generic-name ([2a7f443](https://github.com/HSP-Direct-LLC/eslint-config/commit/2a7f443f7476978b76388bba51462b6c325d2798))

## [1.1.1](https://github.com/HSP-Direct-LLC/eslint-config/compare/eslint-config-v1.1.0...eslint-config-v1.1.1) (2026-07-01)


### Bug Fixes

* **config:** scope the type-aware TS config to TS files ([d4bd204](https://github.com/HSP-Direct-LLC/eslint-config/commit/d4bd204767f9a231a757cbf81a73dd8e020f8119))
* **config:** scope the type-aware TS config to TS files ([4f764b9](https://github.com/HSP-Direct-LLC/eslint-config/commit/4f764b9203155cd08df3ac800014fabe6c69951b))

## [1.1.0](https://github.com/HSP-Direct-LLC/eslint-config/compare/eslint-config-v1.0.0...eslint-config-v1.1.0) (2026-06-30)


### Features

* add the five deferred type-hygiene rules ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([8e73c6f](https://github.com/HSP-Direct-LLC/eslint-config/commit/8e73c6f2101941b66c2f892b6fa1fc3b73abfd85))
* **config:** wire the five deferred rules at error ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([d8f7eb4](https://github.com/HSP-Direct-LLC/eslint-config/commit/d8f7eb40bb99435e52346febd2eee7016f2fd951))
* **rules:** add dts-in-typings ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([a6c5d2e](https://github.com/HSP-Direct-LLC/eslint-config/commit/a6c5d2e704f678888ab996e7b6929efbedaefe5d))
* **rules:** add named-hook-return-type ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([bee3381](https://github.com/HSP-Direct-LLC/eslint-config/commit/bee33812d47a3fa318a175308c5802d087870eb5))
* **rules:** add no-jsx-ternary ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([e4e11df](https://github.com/HSP-Direct-LLC/eslint-config/commit/e4e11df64a37b42163d4671b28581c1fe135d656))
* **rules:** add no-type-suffix-in-name ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([5876dc6](https://github.com/HSP-Direct-LLC/eslint-config/commit/5876dc660eea533675fde8424a472e14a10ecb6e))
* **rules:** add schema-one-per-file ([#2](https://github.com/HSP-Direct-LLC/eslint-config/issues/2)) ([2afa64a](https://github.com/HSP-Direct-LLC/eslint-config/commit/2afa64a96c9ca9d9434e83e7b40545319bd3d6e8))


### Bug Fixes

* **rules:** address Copilot review — report node, message wording, spec status ([2a14492](https://github.com/HSP-Direct-LLC/eslint-config/commit/2a1449246ab9538e6f6d8fecee8cd823f0aa40dc))

## 1.0.0 (2026-06-30)


### Features

* assemble the plugin (rules + config-preset getters + factories) ([007f6d2](https://github.com/HSP-Direct-LLC/eslint-config/commit/007f6d220a3be8a3d1570f6a11b6ad1bb1e4415c))
* **config:** withBase with caller-configurable import groups ([f1875c7](https://github.com/HSP-Direct-LLC/eslint-config/commit/f1875c757be5ecc27b4d3c3293873255f52802dd))
* **config:** withReact (+ componentLibrary) and withTailwind ([c4b3657](https://github.com/HSP-Direct-LLC/eslint-config/commit/c4b3657e64d74c8ad3f6d8da2665c33bb59e6ddb))
* **config:** withTypescript wires the hsp rules at error ([7d69960](https://github.com/HSP-Direct-LLC/eslint-config/commit/7d69960e4c8f7d9f17cc8ffca52cf61d75d5fa4f))
* **rules:** port the three HSP type-hygiene rules to TypeScript ([7397cfe](https://github.com/HSP-Direct-LLC/eslint-config/commit/7397cfe595926a69734b1fffb1ebe038ec0faa42))


### Bug Fixes

* harden ci gate + resolve named-as-default-member warnings ([b1c8acf](https://github.com/HSP-Direct-LLC/eslint-config/commit/b1c8acffb8b9394b9b08a8d5795ff62b7161e540))
