import { createFileRoute, notFound } from '@tanstack/react-router'
import { listAllBattlesQueryOptions } from '#/api/wars.ts'
import { useQuery } from '@tanstack/react-query'
import { formatYear } from '#/lib/format.ts'
import { Label } from '#/components/badge.tsx'
import { SwordGroundArt } from '#/components/art.tsx'
import { BattleCard } from '#/components/battle-card.tsx'
import { Pagination } from '#/components/pagination.tsx'
import { PageGrid } from '#/components/other-sites.tsx'
import { itemListJsonLd, jsonLdScript } from '#/lib/jsonld.ts'
import { parsePageParam } from '#/lib/pagination.ts'
import { absoluteUrl } from '#/lib/site.ts'
import type { PageSearch } from '#/lib/pagination.ts'

const PAGE_SIZE = 24

/* Anything outside recorded history is not a year — treat it as a 404
   (and a 200 "no battles" page for e.g. /999999 would be a soft 404). */
const MIN_YEAR = -5000
const MAX_YEAR = 2100

function parseYear(raw: string): number | null {
  if (!/^-?\d+$/.test(raw)) return null
  const year = Number(raw)
  return year >= MIN_YEAR && year <= MAX_YEAR ? year : null
}

export const Route = createFileRoute('/$year/')({
  validateSearch: (search: Record<string, unknown>): PageSearch => ({
    page: parsePageParam(search),
  }),
  loaderDeps: ({ search: { page } }) => ({ page: page ?? 1 }),
  loader: async ({ context, params, deps }) => {
    const year = parseYear(params.year)
    if (year === null) throw notFound()
    return context.queryClient.ensureQueryData(
      listAllBattlesQueryOptions({
        year,
        page: deps.page,
        pageSize: PAGE_SIZE,
      }),
    )
  },
  head: ({ params, loaderData, match }) => {
    const year = parseYear(params.year)
    if (year === null) return { meta: [] }

    const meta: Record<string, string>[] = [
      { title: `${formatYear(year)} — War History Archive` },
      {
        name: 'description',
        content: loaderData
          ? `${loaderData.total} battles and conflicts from the year ${formatYear(year)}, with participants, locations, and outcomes.`
          : `Battles and conflicts from the year ${formatYear(year)}.`,
      },
      {
        property: 'og:title',
        content: `${formatYear(year)} — War History Archive`,
      },
      {
        property: 'og:url',
        content: absoluteUrl(`/${year}`, match.search.page),
      },
    ]
    // Years with no recorded battles get crawled as empty pages otherwise.
    if (loaderData && loaderData.total === 0) {
      meta.push({ name: 'robots', content: 'noindex' })
    }

    return {
      meta,
      links: [
        { rel: 'canonical', href: absoluteUrl(`/${year}`, match.search.page) },
      ],
      // Empty years are noindex — don't advertise their (missing) items.
      scripts:
        loaderData && loaderData.total > 0
          ? [
              jsonLdScript(
                itemListJsonLd(
                  loaderData.items.map((b) => ({
                    name: `Battle of ${b.name}`,
                    url: absoluteUrl(`/battles/${b.id}`),
                  })),
                ),
              ),
            ]
          : [],
    }
  },
  component: YearPage,
})

function YearPage() {
  const { year } = Route.useParams()
  const { page: pageParam } = Route.useSearch()
  const page = pageParam ?? 1
  const navigate = Route.useNavigate()

  const battlesQuery = useQuery(
    listAllBattlesQueryOptions({
      year: Number(year),
      page,
      pageSize: PAGE_SIZE,
    }),
  )

  const {
    items: battles = [],
    total = 0,
    totalPages = 1,
  } = battlesQuery.data ?? { items: [], total: 0, totalPages: 1 }

  const handlePageChange = (newPage: number) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: newPage === 1 ? undefined : newPage,
      }),
    })
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <header className="border-b border-border pb-8">
        <div className="flex items-baseline gap-3">
          <h1 className="text-3xl font-semibold tracking-tight tabular-nums md:text-4xl">
            {formatYear(Number(year))}
          </h1>
          <Label>
            {total} {total === 1 ? 'battle' : 'battles'}
          </Label>
        </div>
      </header>

      <PageGrid>
        <div className="py-6">
          {battles.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-20 text-center">
              <SwordGroundArt className="h-20 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No battles recorded for this year
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {battles.map((battle) => (
                <BattleCard key={battle.id} battle={battle} />
              ))}
            </div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      </PageGrid>
    </div>
  )
}
