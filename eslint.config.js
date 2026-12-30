//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

export default [
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    ignores: [
      'eslint.config.js',
      'prettier.config.js',
      'data-clean',
      'dist',
      '.kilo',
      '.cloudflare',
      'src/routeTree.gen.ts',
      // Legacy node-postgres tooling kept out of tsc as well — not part of
      // the build, rewritten for D1 eventually.
      'scripts/seed-db.ts',
      'scripts/enrich-db.ts',
      'scripts/out/**',
    ],
  },
]
