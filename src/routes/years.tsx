import { createFileRoute, Link } from '@tanstack/react-router'
import { yearsOverviewQueryOptions } from '#/api/wars.ts'
import { formatYear } from '#/lib/format.ts'
import { PageHeader } from '#/components/page-header.tsx'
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
      <PageHeader
        kicker="Index III"
        title="Years"
        lede={
          <>
            {totalBattles} recorded engagements, century by century. Each year
            links to its battles.
          </>
        }
      />

      <PageGrid>
        {centuries.map((c) => (
          <section
            key={c.century}
            aria-label={centuryLabel(c.century)}
            className="grid gap-4 border-b border-border py-6 md:grid-cols-[14rem_1fr] md:gap-10"
          >
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                {centuryLabel(c.century)}
              </h2>
              <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                {c.total} {c.total === 1 ? 'battle' : 'battles'}
              </div>
              {/* Relative load bar (sqrt-scaled so quiet centuries stay visible) */}
              <div
                className="mt-3 h-1 overflow-hidden rounded-full bg-muted"
                role="presentation"
              >
                <div
                  className="h-full rounded-full bg-accent/70"
                  style={{
                    width: `${Math.sqrt(c.total / maxTotal) * 100}%`,
                  }}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-start content-start gap-1.5">
              {c.topYears.map((y) => (
                <Link
                  key={y.year}
                  to="/$year"
                  params={{ year: String(y.year) }}
                  className="rounded-md bg-muted/70 px-2.5 py-1 text-sm font-medium tabular-nums transition-colors hover:bg-accent/20"
                >
                  {formatYear(y.year)}
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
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
