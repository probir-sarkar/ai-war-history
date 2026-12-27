/**
 * Ambient env types for the node scripts (`scripts/`, `drizzle.config.ts`).
 * Values are loaded from `.env` via dotenv; `bun run db:*` and `db:enrich`
 * require DATABASE_URL, so it is typed as defined.
 */
declare namespace NodeJS {
  interface ProcessEnv {
    DATABASE_URL: string
    OPENAI_BASE_URL?: string
    OPENAI_API_KEY?: string
  }
}
