/**
 * One-shot migration: export the wh_restore Postgres data to SQL files that
 * `wrangler d1 execute war-history --remote --file <x>` can apply.
 *
 * Dialect conversions:
 * - theatres (text[] in PG)  -> JSON text  ('["Land","Sea"]')
 * - casualties (jsonb in PG) -> JSON text (pg already parses it to an object)
 * - massacre (bool)          -> 1/0
 *
 * Password comes from ~/.pgpass (host:port:db:user:password), never a CLI arg.
 */
import fs from 'node:fs'
import path from 'node:path'
import { Client } from 'pg'

const OUT_DIR = 'scripts/out/d1-data'
const ROWS_PER_BATCH = 200
const BYTES_PER_FILE = 2_000_000

function pgPassCredentials(): {
  host: string
  port: number
  user: string
  password: string
} {
  const line = fs
    .readFileSync(path.join(process.env.HOME ?? '', '.pgpass'), 'utf8')
    .split('\n')
    .find((l) => l.includes('wh_restore') || l.includes(':postgres:'))
  if (!line) throw new Error('No matching line in ~/.pgpass for wh_restore')
  const [host, port, , user, password] = line.trim().split(':')
  return { host, port: Number(port), user, password }
}

const lit = (v: unknown): string => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? '1' : '0'
  if (typeof v === 'string' && v.startsWith('{') && v.endsWith('}')) {
    // PG enum-array literal like {Land,Sea} (pg cannot parse custom enum types)
    const items = v.slice(1, -1) ? v.slice(1, -1).split(',') : []
    return lit(items)
  }
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v)
  return `'${s.replace(/'/g, "''")}'`
}

const { host, port, user, password } = pgPassCredentials()
const client = new Client({
  host,
  port,
  user,
  password,
  database: 'wh_restore',
})
await client.connect()

fs.rmSync(OUT_DIR, { recursive: true, force: true })
fs.mkdirSync(OUT_DIR, { recursive: true })

let fileNo = 0
let bytes = 0
let buf: string[] = []
const counts: Record<string, number> = {}

function flush(force = false) {
  if (buf.length === 0) return
  if (!force && bytes < BYTES_PER_FILE && buf.length < ROWS_PER_BATCH * 8)
    return
  fileNo += 1
  const name = `${OUT_DIR}/${String(fileNo).padStart(3, '0')}.sql`
  fs.writeFileSync(name, `BEGIN;\n${buf.join('\n')}\nCOMMIT;\n`)
  bytes = 0
  buf = []
}

async function exportTable(
  table: string,
  cols: string[],
  transform: (row: any) => unknown[],
  orderBy = 'id',
  batchSize = ROWS_PER_BATCH,
) {
  const { rows } = await client.query(
    `SELECT ${cols.join(', ')} FROM ${table} ORDER BY ${orderBy}`,
  )
  counts[table] = rows.length
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize)
    const values = chunk
      .map((row) => `(${transform(row).map(lit).join(', ')})`)
      .join(',\n')
    const stmt = `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n${values};\n`
    buf.push(stmt)
    bytes += stmt.length
    flush()
  }
  flush(true)
}

await exportTable('countries', ['id', 'name'], (r) => [r.id, r.name])
await exportTable('participants', ['id', 'name'], (r) => [r.id, r.name])
await exportTable('wars', ['id', 'name', 'summary'], (r) => [
  r.id,
  r.name,
  r.summary,
])
await exportTable(
  'battles',
  [
    'id',
    'name',
    'year',
    'latitude',
    'longitude',
    'scale',
    'massacre',
    'theatres',
    'summary',
    'casualties',
    'country_id',
    'winner_id',
    'loser_id',
    'war_id',
  ],
  (r) => [
    r.id,
    r.name,
    r.year,
    r.latitude,
    r.longitude,
    r.scale,
    r.massacre,
    r.theatres,
    r.summary,
    r.casualties,
    r.country_id,
    r.winner_id,
    r.loser_id,
    r.war_id,
  ],
  'id',
  // Long summaries push statements near D1's 100KB SQL limit, so battles use
  // small multi-row batches.
  25,
)
await exportTable(
  'battles_to_participants',
  ['battle_id', 'participant_id'],
  (r) => [r.battle_id, r.participant_id],
  'battle_id, participant_id',
)

await client.end()
console.log('exported:', JSON.stringify(counts))
console.log('files:', fs.readdirSync(OUT_DIR).join(', '))
console.log(
  'total bytes:',
  fs
    .readdirSync(OUT_DIR)
    .reduce((n, f) => n + fs.statSync(path.join(OUT_DIR, f)).size, 0),
)
