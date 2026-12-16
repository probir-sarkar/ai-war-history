/**
 * Render-time data-quality guards. The raw rows contain a handful of
 * contradictions (battle years outside the parent war's timespan, BC/AD
 * sign flips) and some LLM enrichment that references its own prompt
 * instead of the battle. Pages use these helpers to omit or correct such
 * output without a data migration.
 */

/** Enrichment scale rubric (scripts/enrich-db.ts): 1 = skirmish … 6 = campaign-scale. */
const SCALE_LABELS: Record<number, string> = {
  1: 'Skirmish or raid',
  2: 'Minor action',
  3: 'Significant battle',
  4: 'Major battle',
  5: 'Large decisive battle',
  6: 'Campaign-scale operation',
}

/** Human-readable engagement magnitude; null when the row has none. */
export function scaleLabel(scale: number | null | undefined): string | null {
  if (scale == null) return null
  return SCALE_LABELS[scale] ?? null
}

const META_SUMMARY_PATTERNS = [
  'provided information',
  'cannot be confirmed',
  'cannot be verified',
  'not possible to',
  'poorly documented',
  'no reliable',
  'unreliable',
  'contradiction',
  'lacks documentation',
  'no information is available',
  'no further information',
  'record does not',
  'the data does not',
  'appears to be',
  'unclear',
] as const

/**
 * True when an enriched summary reads as raw model output — it references
 * the prompt or refuses instead of describing the battle. Such text must
 * never reach the page or its metadata.
 */
export function isMetaSummary(summary: string): boolean {
  const lower = summary.toLowerCase()
  return META_SUMMARY_PATTERNS.some((p) => lower.includes(p))
}

/** Summary usable for display and metadata; null when it fails the guard. */
export function usableSummary(
  summary: string | null | undefined,
): string | null {
  return summary && !isMetaSummary(summary) ? summary : null
}

/**
 * Entity names as visitors see them. The source data wrapped a few long
 * names across lines, leaving artifacts like "Ad- miralty Islands" — a
 * letter-hyphen-space inside a name is that artifact rather than real
 * orthography, so the halves are rejoined ("Saxe-Coburg" stays intact).
 * Names truncated by the cleaning pipeline ("Ka-") have no recoverable
 * full form and pass through as they are.
 */
export function tidyName(name: string): string {
  return name.replace(/(\p{L})- (?=\p{L})/gu, '$1')
}

export interface YearSpan {
  minYear: number | null
  maxYear: number | null
}

/**
 * The battle year a page may show, or null when the row contradicts its
 * parent war. A year outside the war's timespan is suppressed; a BC/AD
 * sign flip — magnitude inside the span, era flipped — is corrected.
 */
export function battleDisplayYear(
  year: number,
  span: YearSpan | null | undefined,
): number | null {
  if (!span || span.minYear === null || span.maxYear === null) return year
  const { minYear, maxYear } = span
  if (year >= minYear && year <= maxYear) return year
  if (year > 0 && maxYear < 0 && -year >= minYear && -year <= maxYear)
    return -year
  if (year < 0 && minYear > 0 && -year >= minYear && -year <= maxYear)
    return -year
  return null
}
