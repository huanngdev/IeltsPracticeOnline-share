import globals from 'globals'
import { defineConfig, globalIgnores } from 'eslint/config'
import { config as baseConfig } from './base.js'

/** @type {import('eslint').Linter.Config[]} */
export const config = defineConfig([
  globalIgnores(['dist', 'dist/**']),
  ...baseConfig,
  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
        Bun: 'readonly',
      },
    },
  },
])
