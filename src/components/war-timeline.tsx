import { Link } from '@tanstack/react-router'
import { formatYear } from '#/lib/format.ts'
import { Label } from '#/components/badge.tsx'
import type { YearCount } from '#/api/schema.ts'

/**
 * Battles-per-year strip for one war: a thin bar per recorded year, height
 * proportional to its count, each bar linking to the year page. Pure divs —
 * no chart dependency. Marked decorative for assistive tech (the year links
 * are also reachable through every battle row); bars opt out of the tab
 * order to avoid a hundred hidden stops.
 */
export function WarTimeline({ data }: { data: YearCount[] }) {
  if (data.length === 0) return null
  const max = Math.max(...data.map((d) => d.count))
  const first = data[0].year
  const last = data[data.length - 1].year

  return (
    <section className="border-b border-border py-10">
      <Label className="mb-4">Battles per year</Label>
      <div
        role="img"
        aria-label={`Battles per year from ${formatYear(first)} to ${formatYear(last)}; bar height shows each year's share of the war's battles.`}
        className="flex h-20 items-end gap-px overflow-hidden"
      >
        {data.map((d) => {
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
      <div className="mt-2 flex justify-between text-xs tabular-nums text-muted-foreground">
        <span>{formatYear(first)}</span>
        <span>{formatYear(last)}</span>
      </div>
    </section>
  )
}
