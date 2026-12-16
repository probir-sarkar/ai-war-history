import { createFileRoute, Link } from '@tanstack/react-router'
import { yearsOverviewQueryOptions } from '#/api/wars.ts'
import { formatYear } from '#/lib/format.ts'
import { PageGrid } from '#/components/other-sites.tsx'
import { absoluteUrl } from '#/lib/site.ts'

export const Route = createFileRoute('/years')({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(yearsOverviewQueryOptions()),
  head: ({ loaderData }) => ({
    meta: [
      { title: 'Years — War History Archive' },
      {
        name: 'description',
        content: loaderData
          ? `Browse ${loaderData.reduce((s, c) => s + c.total, 0)} recorded battles by century and year, from antiquity to now.`
          : 'Browse recorded battles by century and year.',
      },
      { property: 'og:title', content: 'Years — War History Archive' },
      { property: 'og:url', content: absoluteUrl('/years') },
    ],
    links: [{ rel: 'canonical', href: absoluteUrl('/years') }],
  }),
  component: YearsIndex,
})

function ordinal(n: number): string {
  const rem10 = n % 10
  const rem100 = n % 100
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`
  if (rem10 === 1) return `${n}st`
  if (rem10 === 2) return `${n}nd`
  if (rem10 === 3) return `${n}rd`
  return `${n}th`
}

/** `floor(year / 100) * 100` → a spoken label: -300 → "3rd century BC". */
function centuryLabel(centuryStart: number): string {
  if (centuryStart < 0) return `${ordinal(-centuryStart / 100)} century BC`
  return `${ordinal(centuryStart / 100 + 1)} century`
}

function YearsIndex() {
  const centuries = Route.useLoaderData()
  const totalBattles = centuries.reduce((s, c) => s + c.total, 0)
  const maxTotal = Math.max(1, ...centuries.map((c) => c.total))

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="border-b border-foreground pb-10">
        <div className="font-mono text-[10px] uppercase tracking-[0.25em]">
          Index III
        </div>
        <h1 className="font-serif text-5xl md:text-6xl mt-3">Years</h1>
        <p className="mt-4 max-w-xl font-serif text-lg leading-relaxed text-foreground/70">
          {totalBattles} recorded engagements, century by century. Each year
          links to its battles.
        </p>
      </header>

      <PageGrid>
        {centuries.map((c) => (
          <section
            key={c.century}
            aria-label={centuryLabel(c.century)}
            className="grid md:grid-cols-[14rem_1fr] gap-4 md:gap-10 py-7 border-b border-border"
          >
            <div>
              <h2 className="font-serif text-2xl leading-tight">
                {centuryLabel(c.century)}
              </h2>
              <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-foreground/60 tabular-nums">
                {c.total} {c.total === 1 ? 'battle' : 'battles'}
              </div>
              {/* Relative load bar (sqrt-scaled so quiet centuries stay visible) */}
              <div
                className="mt-3 h-1 bg-muted overflow-hidden rounded-sm"
                role="presentation"
              >
                <div
                  className="h-full bg-accent/60"
                  style={{
                    width: `${Math.sqrt(c.total / maxTotal) * 100}%`,
                  }}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-start content-start gap-2">
              {c.topYears.map((y) => (
                <Link
                  key={y.year}
                  to="/$year"
                  params={{ year: String(y.year) }}
                  className="group px-3 py-1.5 bg-background border border-border rounded-sm hover:border-foreground/50 hover:bg-accent/5 transition-colors"
                >
                  <span className="font-serif group-hover:underline underline-offset-4 decoration-1">
                    {formatYear(y.year)}
                  </span>
                  <span className="ml-2 font-mono text-[10px] tabular-nums text-foreground/60">
                    {y.count}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </PageGrid>
    </div>
  )
}
