import { createServerFn } from '@tanstack/react-start'
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { and, eq, like, sql } from 'drizzle-orm'
import { getDb } from '#/db/index.ts'
import {
  battles,
  battlesToParticipants,
  countries,
  participants,
  wars,
} from '#/db/schema.ts'
import { usableSummary } from '#/lib/quality.ts'
import { idParam, pageInput, pageSizeInput } from '#/api/schema.ts'
import type {
  battleWithWarSchema,
  warWithBattleCountSchema,
  BattleDetail,
  CenturySummary,
  Paginated,
  WarOverview,
  YearCount,
} from '#/api/schema.ts'

const WARS_PER_PAGE = 12

/* Every battle read below is a single SQL statement — the RQB nests
   relations with json_agg, no manual joins or row folding. */

const getWarInput = z.object({ warId: idParam })

export const getWar = createServerFn({ method: 'GET' })
  .validator(getWarInput)
  .handler(async ({ data }): Promise<WarOverview | null> => {
    const db = getDb()
    const id = Number(data.warId)

    const war = await db.query.wars.findFirst({ where: { id } })
    if (!war) return null

    // Summaries that read as raw model output never leave the API — pages
    // and payloads all get the sanitized value.
    const summary = usableSummary(war.summary)

    // Stats are aggregations over the war's battles; RQB has none, so the
    // core builder (plus two raw SELECTs) computes them without loading
    // the battles themselves. The percentiles give pages a display span
    // that a few wildly misfiled rows can't distort. SQLite has no
    // percentile_cont, so the years ride back and we interpolate in JS
    // (same linear-interpolation semantics as Postgres).
    const [aggRows, combatantRows, theatreRows, yearRows] = await Promise.all([
      db
        .select({
          battleCount: sql<number>`count(*)`.mapWith(Number),
          minYear: sql<number | null>`min(${battles.year})`,
          maxYear: sql<number | null>`max(${battles.year})`,
        })
        .from(battles)
        .where(eq(battles.warId, id)),
      db.all(
        sql`select distinct name from (
              select c.name from ${battles} b
                join ${countries} c on c.id = b.country_id
                where b.war_id = ${id}
              union
              select c.name from ${battles} b
                join ${countries} c on c.id = b.winner_id
                where b.war_id = ${id}
              union
              select c.name from ${battles} b
                join ${countries} c on c.id = b.loser_id
                where b.war_id = ${id}
              union
              select p.name from ${battles} b
                join ${battlesToParticipants} bp on bp.battle_id = b.id
                join ${participants} p on p.id = bp.participant_id
                where b.war_id = ${id}
            ) names
            where trim(name) <> ''
            order by name`,
      ),
      // SQLite has no unnest; JSON1's json_each explodes the theatres array.
      db.all(
        sql`select distinct je.value as name
            from ${battles} b, json_each(b.theatres) je
            where b.war_id = ${id}
            order by name`,
      ),
      db
        .select({ year: battles.year })
        .from(battles)
        .where(eq(battles.warId, id)),
    ])

    const agg = aggRows.at(0)

    /** Postgres percentile_cont semantics: linear interpolation between order stats. */
    const percentile = (values: number[], p: number): number | null => {
      const ys = [...values].sort((a, b) => a - b)
      if (ys.length === 0) return null
      const idx = p * (ys.length - 1)
      const lo = Math.floor(idx)
      const hi = Math.ceil(idx)
      return ys[lo] + (ys[hi] - ys[lo]) * (idx - lo)
    }

    const years = yearRows.map((r) => r.year)

    return {
      id: war.id,
      name: war.name,
      summary,
      stats: {
        battleCount: agg?.battleCount ?? 0,
        minYear: agg?.minYear ?? null,
        maxYear: agg?.maxYear ?? null,
        eraSpan: {
          minYear:
            percentile(years, 0.05) != null
              ? Math.round(percentile(years, 0.05)!)
              : null,
          maxYear:
            percentile(years, 0.95) != null
              ? Math.round(percentile(years, 0.95)!)
              : null,
        },
        combatants: (combatantRows as { name: string }[]).map((r) =>
          String(r.name),
        ),
        theatres: (theatreRows as { name: string }[]).map((r) =>
          String(r.name),
        ),
      },
    }
  })

const getBattleInput = z.object({ battleId: idParam })

export const getBattle = createServerFn({ method: 'GET' })
  .validator(getBattleInput)
  .handler(async ({ data }): Promise<BattleDetail | null> => {
    const db = getDb()
    const battle = await db.query.battles.findFirst({
      where: { id: Number(data.battleId) },
      with: {
        country: true,
        winner: true,
        loser: true,
        participants: true,
        war: true,
      },
    })
    if (!battle) return null

    // The parent war's min/max battle years ride along so pages can hide or
    // correct battle years that contradict it (no extra round trip cost —
    // a single aggregate on the war_id index).
    const spanRows = await db
      .select({
        minYear: sql<number | null>`min(${battles.year})`,
        maxYear: sql<number | null>`max(${battles.year})`,
      })
      .from(battles)
      .where(eq(battles.warId, battle.warId))

    return {
      ...battle,
      // Meta-model output never leaves the API — pages and the client
      // transport payload all get the sanitized value.
      summary: usableSummary(battle.summary),
      warSpan: spanRows.at(0) ?? { minYear: null, maxYear: null },
    }
  })

const listAllBattlesInput = z.object({
  year: z.coerce.number().int().optional(),
  warId: z.coerce.number().int().optional(),
  page: pageInput,
  pageSize: pageSizeInput,
})

export const listAllBattles = createServerFn({ method: 'GET' })
  .validator(listAllBattlesInput)
  .handler(
    async ({
      data: { year, warId, page, pageSize },
    }): Promise<Paginated<typeof battleWithWarSchema>> => {
      const db = getDb()
      const conditions = [
        ...(year !== undefined ? [eq(battles.year, year)] : []),
        ...(warId !== undefined ? [eq(battles.warId, warId)] : []),
      ]
      // Core-builder condition for $count; the RQB keeps its object filter.
      const coreWhere = conditions.length > 0 ? and(...conditions) : undefined
      const rqbWhere =
        conditions.length > 0
          ? {
              ...(year !== undefined && { year }),
              ...(warId !== undefined && { warId }),
            }
          : undefined

      const fetchPage = (p: number) =>
        db.query.battles.findMany({
          where: rqbWhere,
          with: {
            country: true,
            winner: true,
            loser: true,
            participants: true,
            war: true,
          },
          orderBy: { year: 'asc', id: 'asc' },
          limit: pageSize,
          offset: (p - 1) * pageSize,
        })

      // Page items and total run as one parallel round-trip pair; the
      // count is index-backed.
      const [items, total] = await Promise.all([
        fetchPage(page),
        db.$count(battles, coreWhere),
      ])

      const totalPages = Math.max(1, Math.ceil(total / pageSize))

      // A page past the end is empty; fall back to the first page.
      if (items.length === 0 && page > 1) {
        return { items: await fetchPage(1), total, totalPages, currentPage: 1 }
      }

      return {
        items,
        total,
        totalPages,
        currentPage: Math.min(page, totalPages),
      }
    },
  )

const homePageInput = z.object({
  page: pageInput,
  warName: z.string().optional(),
})

export const homePage = createServerFn({ method: 'GET' })
  .validator(homePageInput)
  .handler(
    async ({
      data: { page, warName },
    }): Promise<Paginated<typeof warWithBattleCountSchema>> => {
      const db = getDb()

      // Wars with battle counts; RQB has no aggregations, so this stays a
      // core query. The filtered total rides along as count(*) over ().
      const fetchPage = async (p: number) =>
        db
          .select({
            id: wars.id,
            name: wars.name,
            battle_count: sql<number>`count(${battles.id})`
              .mapWith(Number)
              .as('battle_count'),
            total: sql<number>`count(*) over ()`.mapWith(Number),
          })
          .from(wars)
          .leftJoin(battles, eq(battles.warId, wars.id))
          .where(warName ? like(wars.name, `%${warName}%`) : undefined)
          .groupBy(wars.id, wars.name)
          // Best-documented wars first; the id tiebreak keeps pages stable.
          .orderBy(sql`battle_count desc`, wars.id)
          .limit(WARS_PER_PAGE)
          .offset((p - 1) * WARS_PER_PAGE)

      let rows = await fetchPage(page)

      // A page past the end returns no rows (so no window total); fall
      // back to the first page.
      if (rows.length === 0 && page > 1) {
        rows = await fetchPage(1)
      }

      const total = rows.at(0)?.total ?? 0
      const totalPages = Math.max(1, Math.ceil(total / WARS_PER_PAGE))

      return {
        items: rows.map((w) => ({
          id: w.id,
          name: w.name,
          battle_count: w.battle_count,
        })),
        total,
        totalPages,
        currentPage: rows.length === 0 ? 1 : Math.min(page, totalPages),
      }
    },
  )

/* Query-cache bridges: loaders' ensureQueryData and components' useQuery
   both call these so a page's SSR fetch and client refetch share one cache
   entry per input. getWar/getBattle are awaited directly in loaders and
   never cached, so they have no helper. */

export const homePageQueryOptions = (input: z.input<typeof homePageInput>) =>
  queryOptions({
    queryKey: ['homePage', input],
    queryFn: () => homePage({ data: input }),
  })

export const listAllBattlesQueryOptions = (
  input: z.input<typeof listAllBattlesInput>,
) =>
  queryOptions({
    queryKey: ['listAllBattles', input],
    queryFn: () => listAllBattles({ data: input }),
  })

const getWarTimelineInput = z.object({ warId: idParam })

/** Battle counts per year for one war, ascending — the war page's timeline. */
export const getWarTimeline = createServerFn({ method: 'GET' })
  .validator(getWarTimelineInput)
  .handler(async ({ data }): Promise<YearCount[]> => {
    const db = getDb()
    return db
      .select({
        year: battles.year,
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(battles)
      .where(eq(battles.warId, Number(data.warId)))
      .groupBy(battles.year)
      .orderBy(battles.year)
  })

export const getWarTimelineQueryOptions = (
  input: z.input<typeof getWarTimelineInput>,
) =>
  queryOptions({
    queryKey: ['getWarTimeline', input],
    queryFn: () => getWarTimeline({ data: input }),
  })

/** Every year's battle count folded into centuries — the years index page. */
export const yearsOverview = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CenturySummary[]> => {
    const db = getDb()
    const rows = await db
      .select({
        year: battles.year,
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(battles)
      .groupBy(battles.year)

    const byCentury = new Map<number, { total: number; years: YearCount[] }>()
    for (const { year, count } of rows) {
      const century = Math.floor(year / 100) * 100
      const entry = byCentury.get(century) ?? { total: 0, years: [] }
      entry.total += count
      entry.years.push({ year, count })
      byCentury.set(century, entry)
    }

    return [...byCentury.entries()]
      .sort(([a], [b]) => a - b)
      .map(([century, { total, years }]) => ({
        century,
        total,
        topYears: [...years]
          .sort((a, b) => b.count - a.count || a.year - b.year)
          .slice(0, 4),
      }))
  },
)

export const yearsOverviewQueryOptions = () =>
  queryOptions({
    queryKey: ['yearsOverview'],
    queryFn: () => yearsOverview(),
  })
