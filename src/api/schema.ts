import { z } from 'zod'

/* Shared API contracts: input params and response shapes. Server-function
   validators and return annotations are assembled from these blocks. */

/** Route params arrive as strings; ids are numeric in the database. */
export const idParam = z.string().regex(/^\d+$/, 'Must be a numeric id')

export const pageInput = z.coerce.number().int().min(1).default(1)

export const pageSizeInput = z.coerce.number().int().min(1).max(100).default(24)

export const countrySchema = z.object({
  id: z.number(),
  name: z.string(),
})

export const participantSchema = z.object({
  id: z.number(),
  name: z.string(),
})

export const warSchema = z.object({
  id: z.number(),
  name: z.string(),
})

/** A war plus its battle count — the home page's list row. */
export const warWithBattleCountSchema = z.object({
  ...warSchema.shape,
  battle_count: z.number(),
})

/** Battle columns exactly as the API exposes them. */
const battleColumnsSchema = {
  id: z.number(),
  name: z.string(),
  year: z.number(),
  latitude: z.number(),
  longitude: z.number(),
  scale: z.number().nullable(),
  massacre: z.boolean().nullable(),
  theatres: z.array(z.enum(['Air', 'Land', 'Sea'])).nullable(),
  countryId: z.number().nullable(),
  winnerId: z.number().nullable(),
  loserId: z.number().nullable(),
  warId: z.number(),
}

/** A battle with its country / winner / loser / participants joined in. */
export const battleWithRelationsSchema = z.object({
  ...battleColumnsSchema,
  country: countrySchema.nullable(),
  winner: countrySchema.nullable(),
  loser: countrySchema.nullable(),
  participants: z.array(participantSchema),
})

/** Same, plus the parent war — the shape every battle list returns. */
export const battleWithWarSchema = battleWithRelationsSchema.extend({
  war: warSchema.nullable(),
})

/**
 * Estimated personnel strength and casualties for the battle's two sides,
 * keyed to the battle's winner/loser columns. Numbers are absolute troop
 * counts; null means unknown. `confidence` grades how well documented the
 * figures are — anything LLM-generated is at best 'estimated'.
 */
export const casualtiesSchema = z.object({
  winnerStrength: z.number().int().nonnegative().nullable(),
  loserStrength: z.number().int().nonnegative().nullable(),
  winnerCasualties: z.number().int().nonnegative().nullable(),
  loserCasualties: z.number().int().nonnegative().nullable(),
  confidence: z.enum(['well-documented', 'estimated', 'speculative']),
})

export type BattleCasualties = z.infer<typeof casualtiesSchema>

/** Timespan of a war's battles, from min/max over the battles table. */
export const yearSpanSchema = z.object({
  minYear: z.number().nullable(),
  maxYear: z.number().nullable(),
})

/**
 * Single-battle detail payload: list fields plus the generated summary and
 * casualty estimates, and the parent war's timespan (pages guard the battle
 * year against it). Lists stay lean — only getBattle carries these.
 */
export const battleDetailSchema = battleWithWarSchema.extend({
  summary: z.string().nullable(),
  casualties: casualtiesSchema.nullable(),
  warSpan: yearSpanSchema,
})

/** A war plus aggregate stats over its battles (all computed in SQL). */
export const warOverviewSchema = z.object({
  ...warSchema.shape,
  summary: z.string().nullable(),
  stats: z.object({
    battleCount: z.number(),
    /** True min/max battle years — the bounds year guards compare against. */
    minYear: z.number().nullable(),
    maxYear: z.number().nullable(),
    /** 5th–95th-percentile battle years — the span pages display, immune
        to a few wildly misfiled rows. */
    eraSpan: yearSpanSchema,
    combatants: z.array(z.string()),
    theatres: z.array(z.string()),
  }),
})

/** One year's battle count — war timelines and the years index. */
export const yearCountSchema = z.object({
  year: z.number(),
  count: z.number(),
})

export type YearCount = z.infer<typeof yearCountSchema>

/** A century's battle total plus its busiest years — the years index. */
export const centurySummarySchema = z.object({
  /** First year of the century, `floor(year / 100) * 100` (negative for BC). */
  century: z.number(),
  total: z.number(),
  topYears: z.array(yearCountSchema),
})

export type CenturySummary = z.infer<typeof centurySummarySchema>

/** Wraps a list schema with the pagination metadata every list returns. */
export const paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number(),
    totalPages: z.number(),
    currentPage: z.number(),
  })

/* Payload types inferred from the schemas above — server functions annotate
   their returns with these so the contracts stay the single source of truth. */
export type BattleWithWar = z.infer<typeof battleWithWarSchema>
export type BattleDetail = z.infer<typeof battleDetailSchema>
export type WarOverview = z.infer<typeof warOverviewSchema>
export type WarWithBattleCount = z.infer<typeof warWithBattleCountSchema>
export type Paginated<T extends z.ZodType> = z.infer<
  ReturnType<typeof paginated<T>>
>
