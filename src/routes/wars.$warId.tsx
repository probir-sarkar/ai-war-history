import * as React from 'react'
import {
  createFileRoute,
  Link,
  notFound,
  redirect,
} from '@tanstack/react-router'
import {
  getWar,
  getWarTimelineQueryOptions,
  listAllBattlesQueryOptions,
} from '#/api/wars.ts'
import { useQuery } from '@tanstack/react-query'
import { formatYear } from '#/lib/format.ts'
import { tidyName, usableSummary } from '#/lib/quality.ts'
import { warIdFromSegment, warSegment } from '#/lib/slug.ts'
import { WarTimeline } from '#/components/war-timeline.tsx'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#/components/ui/collapsible'
import { Badge, Label } from '#/components/badge.tsx'
import { BrokenColumnArt, SwordGroundArt } from '#/components/art.tsx'
import { BattleCard } from '#/components/battle-card.tsx'
import { Pagination } from '#/components/pagination.tsx'
import { PageGrid } from '#/components/other-sites.tsx'
import { breadcrumbJsonLd, jsonLdScript, WEBSITE_ID } from '#/lib/jsonld.ts'
import { parsePageParam } from '#/lib/pagination.ts'
import { absoluteUrl } from '#/lib/site.ts'
import type { PageSearch } from '#/lib/pagination.ts'
import type { WarOverview } from '#/api/schema.ts'
import { ChevronLeft } from 'lucide-react'

const PAGE_SIZE = 24

/** Percentile-trimmed span for display, falling back to the raw bounds. */
function yearBounds(stats: WarOverview['stats']): [number, number] | null {
  if (stats.minYear !== null && stats.maxYear !== null)
    return [stats.minYear, stats.maxYear]
  if (stats.eraSpan.minYear !== null && stats.eraSpan.maxYear !== null)
    return [stats.eraSpan.minYear, stats.eraSpan.maxYear]
  return null
}

/**
 * Collapses degenerate ranges: a war whose bounds agree (First Crusade,
 * Kargil War) renders "1097 AD", not the broken-looking "1097 AD–1097 AD".
 */
function spanText(bounds: [number, number], separator = '–'): string {
  const [lo, hi] = bounds
  return lo === hi
    ? formatYear(lo)
    : `${formatYear(lo)}${separator}${formatYear(hi)}`
}

function eraSpanText(
  stats: WarOverview['stats'],
  separator = '–',
): string | null {
  const bounds =
    stats.eraSpan.minYear !== null && stats.eraSpan.maxYear !== null
      ? [stats.eraSpan.minYear, stats.eraSpan.maxYear]
      : stats.minYear !== null && stats.maxYear !== null
        ? [stats.minYear, stats.maxYear]
        : null
  return bounds ? spanText(bounds as [number, number], separator) : null
}

/**
 * SERP snippet: the full summary can run 400+ chars, and Google truncates
 * descriptions around ~155-160. Lead with the first sentence when it fits
 * (summaries open "The X (1096–1099) was ..."), else clip at a word boundary.
 */
function serpDescription(summary: string, fallback: string): string {
  const text = summary || fallback
  const firstSentence = text.match(/^[^.]+\.\s/)?.[0]?.trim()
  if (firstSentence && firstSentence.length <= 160) return firstSentence
  if (text.length <= 160) return text
  return text.slice(0, 157).replace(/\s+\S*$/, '') + '…'
}

export const Route = createFileRoute('/wars/$warId')({
  validateSearch: (search: Record<string, unknown>): PageSearch => ({
    page: parsePageParam(search),
  }),
  loaderDeps: ({ search: { page } }) => ({ page: page ?? 1 }),
  loader: async ({ context, params, deps }) => {
    const id = warIdFromSegment(params.warId)
    if (id === null) throw notFound()
    const war = await getWar({ data: { warId: String(id) } })
    if (!war) throw notFound()
    // Sanitize before hydration: meta-model output must not ship in the
    // dehydrated payload either.
    const cleanWar = { ...war, summary: usableSummary(war.summary) }

    // Canonical war URLs are `/wars/{id}-{slug}`: bare ids and stale slugs
    // 301 to it so search engines keep exactly one war URL per war.
    const canonical = warSegment(war.id, war.name)
    if (params.warId !== canonical) {
      throw redirect({
        to: '/wars/$warId',
        params: { warId: canonical },
        search: (prev) => prev,
        statusCode: 301,
        throw: true,
      })
    }

    await Promise.all([
      context.queryClient.ensureQueryData(
        listAllBattlesQueryOptions({
          warId: id,
          page: deps.page,
          pageSize: PAGE_SIZE,
        }),
      ),
      context.queryClient.ensureQueryData(
        getWarTimelineQueryOptions({ warId: String(id) }),
      ),
    ])
    return cleanWar
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) return { meta: [] }
    const { stats } = loaderData
    const warPath = `/wars/${warSegment(loaderData.id, loaderData.name)}`
    // Title uses the true battle bounds, not the percentile display span —
    // a percentile range can collapse to one year and read as an error
    // ("First Crusade (1097 AD–1097 AD)") in search results.
    const titleBounds = yearBounds(stats)
    const titleSpan = titleBounds ? spanText(titleBounds) : 'unknown dates'
    const summary = usableSummary(loaderData.summary)
    const description = serpDescription(
      summary ?? '',
      `History of ${loaderData.name}: ${stats.battleCount} battles from ${titleSpan}, with combatants, theatres, locations, and outcomes.`,
    )

    return {
      meta: [
        {
          title: `${loaderData.name} (${titleSpan}) — War History Archive`,
        },
        {
          name: 'description',
          content: description,
        },
        { property: 'og:title', content: loaderData.name },
        {
          property: 'og:description',
          content: `${stats.battleCount} battles documented, ${titleSpan}.`,
        },
        { property: 'og:type', content: 'article' },
        {
          property: 'og:url',
          content: absoluteUrl(warPath, match.search.page),
        },
      ],
      links: [
        {
          rel: 'canonical',
          href: absoluteUrl(warPath, match.search.page),
        },
      ],
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd([
            { name: 'Wars', url: absoluteUrl('/') },
            {
              name: loaderData.name,
              url: absoluteUrl(warPath),
            },
          ]),
        ),
        jsonLdScript({
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: loaderData.name,
          url: absoluteUrl(warPath, match.search.page),
          description: `${stats.battleCount} battles documented, ${titleSpan}.`,
          isPartOf: { '@id': WEBSITE_ID },
        }),
      ],
    }
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center">
      <BrokenColumnArt className="mx-auto h-24 text-muted-foreground/40" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">
        Entry not found
      </h1>
      <Link
        to="/"
        className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        Back to index
      </Link>
    </div>
  ),
  component: WarDetail,
})

function WarDetail() {
  const war = Route.useLoaderData()
  const { page: pageParam } = Route.useSearch()
  const page = pageParam ?? 1
  const navigate = Route.useNavigate()
  const { stats } = war

  // Keyed off the war's real id — the URL param is a slug, so Number(warId)
  // would be NaN and the client query would miss the SSR cache entry.
  const battlesQuery = useQuery(
    listAllBattlesQueryOptions({ warId: war.id, page, pageSize: PAGE_SIZE }),
  )
  const timelineQuery = useQuery(
    getWarTimelineQueryOptions({ warId: String(war.id) }),
  )

  const battles = battlesQuery.data?.items ?? []
  const totalPages = battlesQuery.data?.totalPages ?? 1

  const [moreCombatantsOpen, setMoreCombatantsOpen] = React.useState(false)

  const handlePageChange = (newPage: number) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: newPage === 1 ? undefined : newPage,
      }),
    })
  }

  const span = eraSpanText(stats, ' — ') ?? 'Unknown dates'
  // The span every year-bearing element on the page uses: percentile era
  // span when computable, raw battle bounds otherwise.
  const displaySpan =
    stats.eraSpan.minYear !== null && stats.eraSpan.maxYear !== null
      ? stats.eraSpan
      : { minYear: stats.minYear, maxYear: stats.maxYear }

  return (
    <article className="mx-auto max-w-6xl px-6 py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Wars
      </Link>

      <header className="mt-5">
        <Label className="tabular-nums">{span}</Label>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">
          {war.name}
        </h1>
        {usableSummary(war.summary) && (
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
            {usableSummary(war.summary)}
          </p>
        )}
      </header>

      <PageGrid>
        {/* Stats strip */}
        <section className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card py-5 md:my-8">
          <Stat label="Battles" value={stats.battleCount} />
          <Stat
            label="Timespan"
            value={
              stats.eraSpan.minYear !== null && stats.eraSpan.maxYear !== null
                ? `${stats.eraSpan.maxYear - stats.eraSpan.minYear} yrs`
                : 'Unknown'
            }
          />
          <Stat label="Combatants" value={stats.combatants.length} />
        </section>

        {/* Battles-per-year strip — clamped to the same span the header
            and battle list use, so misfiled outlier years (which would
            stretch the axis across centuries) are excluded */}
        <WarTimeline data={timelineQuery.data ?? []} span={displaySpan} />

        {/* Combatants */}
        {stats.combatants.length > 0 &&
          (() => {
            const defaultCount = 6
            const visibleCombatants = stats.combatants.slice(0, defaultCount)
            const remainingCombatants = stats.combatants.slice(defaultCount)
            const hasMore = remainingCombatants.length > 0

            return (
              <section className="border-b border-border py-8">
                <Label className="mb-4">
                  Combatants ({stats.combatants.length})
                </Label>
                <div className="flex flex-wrap gap-2">
                  {visibleCombatants.map((name) => (
                    <Badge key={name}>{tidyName(name)}</Badge>
                  ))}
                </div>
                {hasMore && (
                  <Collapsible
                    open={moreCombatantsOpen}
                    onOpenChange={setMoreCombatantsOpen}
                  >
                    <CollapsibleContent className="mt-2">
                      <div className="flex flex-wrap gap-2">
                        {remainingCombatants.map((name) => (
                          <Badge key={name}>{tidyName(name)}</Badge>
                        ))}
                      </div>
                    </CollapsibleContent>
                    <CollapsibleTrigger className="mt-4 cursor-pointer text-sm text-muted-foreground underline decoration-dotted underline-offset-4 transition-colors hover:text-foreground">
                      {moreCombatantsOpen
                        ? 'Show less'
                        : `Show ${remainingCombatants.length} more`}
                    </CollapsibleTrigger>
                  </Collapsible>
                )}
              </section>
            )
          })()}

        {/* Theatres */}
        {stats.theatres.length > 0 && (
          <section className="border-b border-border py-8">
            <Label className="mb-4">Theatres</Label>
            <div className="flex flex-wrap gap-2">
              {stats.theatres.map((name) => (
                <Badge key={name} variant="outline">
                  {name}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {/* Battles */}
        <section className="py-8">
          <Label className="mb-4">Battles ({stats.battleCount})</Label>

          {stats.battleCount === 0 ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              <SwordGroundArt className="h-20 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No battles indexed for this war.
              </p>
            </div>
          ) : (
            <ol className="grid gap-3" aria-label="List of battles">
              {battles.map((b, i) => (
                <li key={b.id}>
                  <BattleCard
                    battle={b}
                    warSpan={stats}
                    index={i + 1}
                    showWar={false}
                  />
                </li>
              ))}
            </ol>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </section>
      </PageGrid>
    </article>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="px-5 text-center md:text-left">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tabular-nums leading-snug">
        {value}
      </div>
    </div>
  )
}
