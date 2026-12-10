import type { Linter } from 'eslint'
import antfu from '@antfu/eslint-config'

const config = antfu(
  {
    markdown: false,
    formatters: {
      css: true,
    },
    e18e: false,
    pnpm: true,
    rules: {
      'jsdoc/empty-tags': 0,
      'node/prefer-global/process': 0,
      'regexp/no-unused-capturing-group': 0,
      'no-template-curly-in-string': 0,
      'vue/no-template-shadow': 0,
      'vue/one-component-per-file': 0,
      'style/quote-props': 0,
      'test/prefer-lowercase-title': 0,
      'pnpm/yaml-enforce-settings': 0,
    },
  },
  {
    ignores: [
      'docs/icons/src/icons',
      'docs/src/assets/antd.css',
    ],
  },
  {
    files: ['packages/antdv-next/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        'TSEnumDeclaration[const=true]',
        'TSExportAssignment',
        {
          selector: 'TSInterfaceDeclaration[id.name=/Emits$/]',
          message: 'Emits must be declared as `type XxxEmits = EmitsMap<{ ... }>` (see packages/antdv-next/src/_util/type.ts)',
        },
      ],
    },
  },
  {
    files: [
      'docs/**/*',
      'tests/**/*',
      'docs/**/tests/**/*',
      'playground',
    ],
    rules: {
      'no-console': 0,
      'no-restricted-globals': 0,
      'no-irregular-whitespace': 0,
    },
  },
) as Linter.Config

export default config
