import { createFileRoute } from '@tanstack/react-router'
import { listAllBattlesQueryOptions } from '#/api/wars.ts'
import { useQuery } from '@tanstack/react-query'
import { formatYear } from '#/lib/format.ts'
import { Label } from '#/components/badge.tsx'
import { SwordGroundArt } from '#/components/art.tsx'
import { PageHeader } from '#/components/page-header.tsx'
import { BattleCard } from '#/components/battle-card.tsx'
import { Pagination } from '#/components/pagination.tsx'
import { PageGrid } from '#/components/other-sites.tsx'
import { itemListJsonLd, jsonLdScript } from '#/lib/jsonld.ts'
import { parsePageParam } from '#/lib/pagination.ts'
import { absoluteUrl } from '#/lib/site.ts'
import type { PageSearch } from '#/lib/pagination.ts'

const PAGE_SIZE = 24

export const Route = createFileRoute('/battles/')({
  validateSearch: (search: Record<string, unknown>): PageSearch => ({
    page: parsePageParam(search),
  }),
  loaderDeps: ({ search: { page } }) => ({ page: page ?? 1 }),
  loader: async ({ context, deps }) =>
    context.queryClient.ensureQueryData(
      listAllBattlesQueryOptions({ page: deps.page, pageSize: PAGE_SIZE }),
    ),
  head: ({ loaderData, match }) => ({
    meta: [
      {
        title:
          match.search.page && match.search.page > 1
            ? `Battles (page ${match.search.page}) — War History Archive`
            : 'Battles — War History Archive',
      },
      {
        name: 'description',
        content: loaderData
          ? `All ${loaderData.total} battles indexed across history, each linked to its parent war.`
          : 'All battles indexed across history, linked to their parent war.',
      },
      { property: 'og:title', content: 'Battles — War History Archive' },
      {
        property: 'og:url',
        content: absoluteUrl('/battles', match.search.page),
      },
    ],
    links: [
      { rel: 'canonical', href: absoluteUrl('/battles', match.search.page) },
    ],
    scripts: loaderData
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
  }),
  component: BattlesPage,
})

function BattlesPage() {
  const { page: pageParam } = Route.useSearch()
  const page = pageParam ?? 1
  const navigate = Route.useNavigate()

  const battlesQuery = useQuery(
    listAllBattlesQueryOptions({ page, pageSize: PAGE_SIZE }),
  )

  const {
    items = [],
    total = 0,
    totalPages = 1,
    currentPage = 1,
  } = battlesQuery.data ?? {
    items: [],
    total: 0,
    totalPages: 1,
    currentPage: 1,
  }

  // Get year range from current page items
  const years = items.map((b) => b.year)
  const minYear = years.length > 0 ? Math.min(...years) : 0
  const maxYear = years.length > 0 ? Math.max(...years) : 0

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
      <PageHeader
        kicker="Index II"
        title="Battles"
        lede={
          <>
            {total} engagements catalogued and cross-referenced to their parent
            war. This page spans {formatYear(minYear)} — {formatYear(maxYear)}.
          </>
        }
      />

      <PageGrid>
        <div className="flex items-baseline justify-between py-4">
          <Label>
            {total} {total === 1 ? 'entry' : 'entries'}
          </Label>
          <Label>
            Page {currentPage} / {totalPages}
          </Label>
        </div>

        <section>
          {battlesQuery.isLoading ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Loading…
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
              <SwordGroundArt className="h-20 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No entries match.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {items.map((b) => (
                <BattleCard key={b.id} battle={b} />
              ))}
            </div>
          )}
        </section>

        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </PageGrid>
    </div>
  )
}
