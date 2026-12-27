import { Link } from '@tanstack/react-router'
import { formatYear } from '#/lib/format.ts'
import { Label } from '#/components/badge.tsx'
import type { YearCount } from '#/api/schema.ts'
import type { YearSpan } from '#/lib/quality.ts'

/** At most this many axis labels — enough to read the span, few enough to
    never collide even on a phone. */
const MAX_TICKS = 7

/** Compact tick text: plain number for AD years, era marker only for BC. */
const tickLabel = (year: number) => (year < 0 ? formatYear(year) : String(year))

/**
 * Evenly spaced indices across `length`, always including both ends, for
 * the axis ticks under the bars.
 */
function tickIndices(length: number): Set<number> {
  const ticks = new Set<number>()
  if (length <= MAX_TICKS) {
    for (let i = 0; i < length; i++) ticks.add(i)
    return ticks
  }
  for (let i = 0; i < MAX_TICKS; i++) {
    ticks.add(Math.round((i * (length - 1)) / (MAX_TICKS - 1)))
  }
  return ticks
}

/**
 * Battles-per-year strip for one war: a thin bar per recorded year, height
 * proportional to its count, each bar linking to the year page. Pure divs —
 * no chart dependency. Marked decorative for assistive tech (the year links
 * are also reachable through every battle row); bars opt out of the tab
 * order to avoid a hundred hidden stops.
 *
 * `span` is the war's display span (era span, falling back to raw bounds) —
 * the same guard the battle list applies. Years outside it are misfiled
 * outliers (a stray "1835" in World War II) that would stretch the axis
 * across centuries the war didn't exist and squash the real years flat, so
 * they're excluded here too. If that filter would empty the graph, all
 * years render instead.
 */
export function WarTimeline({
  data,
  span,
}: {
  data: YearCount[]
  span?: YearSpan
}) {
  if (data.length === 0) return null
  const inSpan =
    span && span.minYear !== null && span.maxYear !== null
      ? data.filter((d) => d.year >= span.minYear! && d.year <= span.maxYear!)
      : data
  const years = inSpan.length > 0 ? inSpan : data
  const max = Math.max(...years.map((d) => d.count))
  const first = years[0].year
  const last = years[years.length - 1].year
  const ticks = tickIndices(years.length)

  return (
    <section className="border-b border-border py-10">
      <Label className="mb-4">Battles per year</Label>
      <div
        role="img"
        aria-label={`Battles per year from ${formatYear(first)} to ${formatYear(last)}; bar height shows each year's share of the war's battles.`}
        className="flex h-20 items-end gap-px overflow-hidden"
      >
        {years.map((d) => {
          const label = `${formatYear(d.year)} · ${d.count} ${d.count === 1 ? 'battle' : 'battles'}`
          return (
            <Link
              key={d.year}
              to="/$year"
              params={{ year: String(d.year) }}
              title={label}
              aria-label={label}
              tabIndex={-1}
              className="group/bar flex h-full min-w-px flex-1 items-end focus-visible:outline-none"
            >
              <span
                className="block w-full rounded-t-[2px] bg-foreground/20 transition-colors group-hover/bar:bg-accent"
                style={{ height: `${Math.max(3, (d.count / max) * 100)}%` }}
              />
            </Link>
          )
        })}
      </div>
      {/* Axis ticks: one flex-1 cell per bar so each label sits under its
          own bar; only the sampled indices render text. */}
      <div className="mt-1.5 flex gap-px text-[10px] tabular-nums text-muted-foreground">
        {years.map((d, i) => (
          <div
            key={d.year}
            aria-hidden="true"
            className="min-w-0 flex-1 text-center"
          >
            {ticks.has(i) ? tickLabel(d.year) : ''}
          </div>
        ))}
      </div>
    </section>
  )
}
