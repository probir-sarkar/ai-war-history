import { Link } from '@tanstack/react-router'
import { formatYear } from '#/lib/format.ts'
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
    <section className="py-10 border-b border-border">
      <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-foreground/70 mb-6">
        Battles per year
      </h2>
      <div
        role="img"
        aria-label={`Battles per year from ${formatYear(first)} to ${formatYear(last)}; bar height shows each year's share of the war's battles.`}
        className="flex items-end gap-px h-20 overflow-hidden"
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
              className="group/bar min-w-px flex items-end h-full focus-visible:outline-none flex-1"
            >
              <span
                className="block w-full bg-foreground/25 group-hover/bar:bg-accent transition-colors"
                style={{ height: `${Math.max(3, (d.count / max) * 100)}%` }}
              />
            </Link>
          )
        })}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[9px] uppercase tracking-[0.15em] text-foreground/50 tabular-nums">
        <span>{formatYear(first)}</span>
        <span>{formatYear(last)}</span>
      </div>
    </section>
  )
}
