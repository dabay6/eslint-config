import fs from 'node:fs';
import path from 'node:path';

import tsParser from '@typescript-eslint/parser';
import pluginImport from 'eslint-plugin-import';
import globals from 'globals';
import tsEslint from 'typescript-eslint';

import { withBase } from './base.ts';
import { hspPlugin } from './plugin.ts';
import type { WithTypescriptOptions } from './types/with-typescript-options.type.ts';

export const withTypescript = ({
  internalPatterns = ['@enterprise/.+'],
  namedGroups = [],
  tsconfigRootDir = process.cwd(),
}: WithTypescriptOptions = {}) => {
  const tsConfigFilePath = path.join(tsconfigRootDir, 'tsconfig.json');
  // read tsconfig to get path aliases
  const tsconfig = JSON.parse(fs.readFileSync(tsConfigFilePath, 'utf-8')) as {
    compilerOptions?: { paths?: Record<string, string[]> };
  };
  // map path aliases to glob patterns
  const aliases = Object.keys(tsconfig?.compilerOptions?.paths ?? []).map((alias) => {
    return `^${alias.replace('*', '')}.+`;
  });
  // get all folders in src to add as internal patterns (guard: missing dir returns [])
  let folders: string[] = [];

  try {
    folders = fs
      .readdirSync(path.join(tsconfigRootDir, 'src'), { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory())
      .map((dirent) => {
        return `${dirent.name}/.+`;
      });
  } catch {
    folders = [];
  }

  const baseConfig = [
    ...withBase({ internalPatterns: [...internalPatterns, ...aliases, ...folders, '^#'], namedGroups }),
  ];

  return tsEslint.config(
    ...baseConfig,
    tsEslint.configs.recommended,
    tsEslint.configs.strictTypeCheckedOnly,
    tsEslint.configs.stylisticTypeCheckedOnly,
    pluginImport.flatConfigs.typescript,
    {
      name: 'hsp/typescript',
      languageOptions: {
        globals: {
          ...globals.browser,
          ...globals.jest,
        },
        parser: tsParser,
        parserOptions: {
          ecmaVersion: 'latest',
          project: './tsconfig.json',
          tsconfigRootDir,
        },
      },

      plugins: {
        hsp: hspPlugin,
      },

      rules: {
        // eslint-import-resolver-typescript v4 does not apply customConditions when
        // using TypeScript 6, so it cannot resolve workspace packages via the source
        // export condition (dist/ does not exist). TypeScript itself resolves these
        // correctly, so suppress the false positive here.
        'import/no-unresolved': ['error', { ignore: ['^@enterprise/', '^#'] }],
        // TYPESCRIPT
        '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
        // migrated to biome
        '@typescript-eslint/no-empty-function': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-invalid-void-type': [
          'off',
          {
            allowAsThisParameter: true,
          },
        ],
        '@typescript-eslint/no-misused-promises': [
          'error',
          {
            checksVoidReturn: {
              attributes: false,
            },
          },
        ],
        '@typescript-eslint/no-unnecessary-condition': 'error',
        '@typescript-eslint/no-unnecessary-type-parameters': 'off',
        // migrated to biome
        '@typescript-eslint/no-unused-vars': [
          'off',
          {
            args: 'after-used',
            argsIgnorePattern: '^_',
            ignoreRestSiblings: true,
            vars: 'all',
            varsIgnorePattern: '^_',
          },
        ],
        '@typescript-eslint/no-useless-constructor': 'off',
        '@typescript-eslint/prefer-for-of': 'off',
        '@typescript-eslint/prefer-literal-enum-member': [
          'off',
          {
            allowBitwiseExpressions: true,
          },
        ],
        '@typescript-eslint/prefer-promise-reject-errors': [
          'error',
          {
            allowEmptyReject: true,
          },
        ],
        '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
        // HSP custom rules
        'hsp/no-exported-type-outside-type-file': 'error',
        'hsp/no-inline-object-type': 'error',
        'hsp/one-type-per-type-file': 'error',
      },
      settings: {
        'import/resolver': {
          typescript: {
            alwaysTryTypes: true,
            project: tsConfigFilePath,
          },
        },
      },
    },
    {
      name: 'hsp/tests',
      files: ['**/__tests__/**/*.{ts,tsx}', '**/*.test.{ts,tsx}', '**/*.e2e.{ts,tsx}'],
      rules: {
        'react-refresh/only-export-components': 'off',
        'id-length': 'off',
        'unicorn/no-empty-file': 'off',
        'hsp/no-exported-type-outside-type-file': 'off',
        'hsp/no-inline-object-type': 'off',
      },
    },
  );
};
