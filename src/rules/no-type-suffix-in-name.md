# dabay6/no-type-suffix-in-name

Type and interface names must not end with the redundant `Type` suffix. Where a name appears already
says it is a type, so `Option` says everything `OptionType` does.

- **Presets:** `typescript`, `react`, `ink`, `preact`, `vue`
- **Severity:** error
- **Fixable:** no
- **Test files:** on

## Rule details

A type alias or interface whose name ends in `Type` is reported.

👎 Incorrect:

```ts
type OptionType = string;
export interface UserType {
  a: number;
}
```

👍 Correct:

```ts
type Option = string;
export type UserCardStatus = { a: string };
```

## Options

- `allow` (string array, default `[]`): names where `Type` is part of the word, which are not reported.

```js
'dabay6/no-type-suffix-in-name': ['error', { allow: ['MimeType', 'ContentType'] }],
```
