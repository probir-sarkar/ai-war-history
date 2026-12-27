import { createFileRoute, Link } from '@tanstack/react-router'
import { homePageQueryOptions } from '#/api/wars.ts'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Search, X } from 'lucide-react'
import type { FormEvent } from 'react'

import { Label } from '#/components/badge.tsx'
import { EmblemArt, SwordGroundArt } from '#/components/art.tsx'
import { Pagination } from '#/components/pagination.tsx'
import { PageGrid } from '#/components/other-sites.tsx'
import { itemListJsonLd, jsonLdScript } from '#/lib/jsonld.ts'
import { parsePageParam } from '#/lib/pagination.ts'
import { warSegment } from '#/lib/slug.ts'
import { absoluteUrl } from '#/lib/site.ts'
import type { PageSearch } from '#/lib/pagination.ts'

interface IndexSearch extends PageSearch {
  q?: string | undefined
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): IndexSearch => ({
    page: parsePageParam(search),
    q:
      typeof search.q === 'string' && search.q.trim().length > 0
        ? search.q.trim()
        : undefined,
  }),
  loaderDeps: ({ search: { page, q } }) => ({ page: page ?? 1, q }),
  loader: async ({ context, deps }) =>
    context.queryClient.ensureQueryData(
      homePageQueryOptions({ page: deps.page, warName: deps.q }),
    ),
  head: ({ loaderData, match }) => ({
    meta: [
      {
        title:
          match.search.page && match.search.page > 1
            ? `Wars (page ${match.search.page}) — War History Archive`
            : 'Wars — War History Archive',
      },
      {
        name: 'description',
        content: loaderData
          ? `${loaderData.total} documented wars, from antiquity to now — browse by name, year, combatant, and outcome.`
          : 'A chronological record of armed conflict throughout history.',
      },
      // Canonical drops the `q` filter so search results don't split indexing.
      { property: 'og:title', content: 'War History Archive' },
      { property: 'og:url', content: absoluteUrl('/', match.search.page) },
    ],
    links: [{ rel: 'canonical', href: absoluteUrl('/', match.search.page) }],
    scripts: loaderData
      ? [
          jsonLdScript(
            itemListJsonLd(
              loaderData.items.map((w) => ({
                name: w.name,
                url: absoluteUrl(`/wars/${warSegment(w.id, w.name)}`),
              })),
            ),
          ),
        ]
      : [],
  }),
  component: Index,
})

function Index() {
  const { page: pageParam, q } = Route.useSearch()
  const page = pageParam ?? 1
  const navigate = Route.useNavigate()

  const warsQuery = useQuery(homePageQueryOptions({ page, warName: q }))

  const {
    items = [],
    total = 0,
    totalPages = 1,
    currentPage = 1,
  } = warsQuery.data ?? {
    items: [],
    total: 0,
    totalPages: 1,
    currentPage: 1,
  }

  const handleFilterSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const nextQuery = String(formData.get('q') ?? '').trim()
    navigate({
      search: (prev) => ({
        ...prev,
        q: nextQuery || undefined,
        page: undefined, // Reset to page 1 when filter changes
      }),
    })
  }

  const handleClear = () => {
    navigate({
      search: (prev) => ({ ...prev, q: undefined, page: undefined }),
    })
  }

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
      {/* Hero */}
      <section className="relative pb-10">
        <EmblemArt className="pointer-events-none absolute -top-8 right-0 hidden w-60 text-muted-foreground/25 lg:block xl:w-72" />
        <Label>
          {q ? 'Search results' : 'The Archive'} · {total} entries
        </Label>
        <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
          {q ? (
            <>
              Wars matching <span className="font-medium">“{q}”</span>
            </>
          ) : (
            'A record of conflict, from antiquity to now.'
          )}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Browse documented wars — by name, year, combatant, and outcome. Each
          entry links to its battles.
        </p>
      </section>

      {/* Search */}
      <section className="border-b border-border pb-8">
        <form
          onSubmit={handleFilterSubmit}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="war-search"
              name="q"
              type="search"
              key={q ?? ''}
              defaultValue={q ?? ''}
              placeholder="Search wars by name…"
              className="w-full rounded-lg border border-border bg-card py-2 pr-3 pl-9 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-foreground/30 focus:ring-2 focus:ring-ring/30"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </button>
            {q && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Results meta */}
      <PageGrid>
        <div className="flex items-baseline justify-between py-4">
          <Label>
            {total} {total === 1 ? 'entry' : 'entries'}
          </Label>
          <Label>
            Page {currentPage} / {totalPages}
          </Label>
        </div>

        {/* List */}
        <section>
          <div className="divide-y divide-border rounded-xl border border-border bg-card">
            {warsQuery.isLoading ? (
              <div className="px-5 py-16 text-center text-sm text-muted-foreground">
                Loading…
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-4 px-5 py-16 text-center">
                <SwordGroundArt className="h-20 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  No wars match this search.
                </p>
              </div>
            ) : (
              items.map((w) => (
                <Link
                  key={w.id}
                  to="/wars/$warId"
                  params={{ warId: warSegment(w.id, w.name) }}
                  className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-medium leading-snug">
                      {w.name}
                    </h2>
                    <div className="mt-0.5 text-sm tabular-nums text-muted-foreground md:hidden">
                      {w.battle_count}{' '}
                      {w.battle_count === 1 ? 'battle' : 'battles'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden text-sm tabular-nums text-muted-foreground md:inline">
                      {w.battle_count}{' '}
                      {w.battle_count === 1 ? 'battle' : 'battles'}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))
            )}
          </div>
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
