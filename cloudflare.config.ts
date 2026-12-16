import { bindings, defineConfig } from 'cf/config'

/**
 * Secret-like files were detected but not read or migrated: .env, .env.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig({
  worker: {
    name: 'war-history',
    compatibilityDate: '2026-06-26',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    workersDev: false,
    previewUrls: false,
    placement: {
      region: 'aws:ap-south-2',
    },
    observability: {
      enabled: true,
    },
    env: {
      HYPERDRIVE: bindings.hyperdrive({
        id: '3f4ca4f3ded5496186cd905f69354969',
      }),
    },
  },
})
