import { defineConfig } from 'drizzle-kit'

// D1 (SQLite) dialect. Migrations land in migrations-d1/ and are applied with
// `wrangler d1 migrations apply war-history --remote`. The legacy Postgres
// migrations in migrations/ are kept only for reference/scripts.
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './migrations-d1',
  dialect: 'sqlite',
})
