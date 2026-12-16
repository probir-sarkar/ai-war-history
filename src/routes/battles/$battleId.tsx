import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { getBattle, listAllBattlesQueryOptions } from '#/api/wars.ts'
import { useQuery } from '@tanstack/react-query'
import { formatYear, formatLatitude, formatLongitude } from '#/lib/format.ts'
import {
  battleDisplayYear,
  scaleLabel,
  tidyName,
  usableSummary,
} from '#/lib/quality.ts'
import { warSegment } from '#/lib/slug.ts'
import { breadcrumbJsonLd, jsonLdScript } from '#/lib/jsonld.ts'
import { isoTemporalCoverage } from '#/lib/dates.ts'
import { absoluteUrl } from '#/lib/site.ts'
import { PageGrid } from '#/components/other-sites.tsx'
import { ArrowUpRight } from 'lucide-react'

const RELATED_COUNT = 6

const fmt = (n: number | null) => (n == null ? '—' : n.toLocaleString('en-US'))

export const Route = createFileRoute('/battles/$battleId')({
  loader: async ({ context, params }) => {
    if (!/^\d+$/.test(params.battleId)) throw notFound()
    const result = await getBattle({ data: { battleId: params.battleId } })
    if (!result) throw notFound()
    // Sanitize before hydration so meta-model output never ships in the
    // dehydrated query payload.
    const clean = { ...result, summary: usableSummary(result.summary) }

    // Prefetch same-war battles so the related section renders with the page.
    if (result.war) {
      await context.queryClient.ensureQueryData(
        listAllBattlesQueryOptions({
          warId: result.war.id,
          page: 1,
          pageSize: 24,
        }),
      )
    }
    return clean
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [] }
    // The year is shown only when it doesn't contradict the parent war;
    // summaries that read as raw model output are suppressed everywhere.
    const displayYear = battleDisplayYear(loaderData.year, loaderData.warSpan)
    const yearText = displayYear !== null ? formatYear(displayYear) : null
    const yearTag = yearText !== null ? ` (${yearText})` : ''
    const summary = usableSummary(loaderData.summary)
    const description =
      summary ??
      `Battle of ${loaderData.name}${yearText !== null ? `, ${yearText}` : ''}${loaderData.war ? `. Part of the ${loaderData.war.name}.` : ''}${loaderData.winner ? ` Victor: ${loaderData.winner.name}.` : ''}`
    const warPath = loaderData.war
      ? `/wars/${warSegment(loaderData.war.id, loaderData.war.name)}`
      : null

    return {
      meta: [
        {
          title: `Battle of ${loaderData.name}${yearTag} — War History Archive`,
        },
        { name: 'description', content: description },
        { property: 'og:title', content: `Battle of ${loaderData.name}` },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'article' },
        {
          property: 'og:url',
          content: absoluteUrl(`/battles/${params.battleId}`),
        },
      ],
      links: [
        { rel: 'canonical', href: absoluteUrl(`/battles/${params.battleId}`) },
      ],
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd([
            { name: 'Wars', url: absoluteUrl('/') },
            ...(loaderData.war && warPath
              ? [
                  {
                    name: loaderData.war.name,
                    url: absoluteUrl(warPath),
                  },
                ]
              : []),
            {
              name: `Battle of ${loaderData.name}`,
              url: absoluteUrl(`/battles/${loaderData.id}`),
            },
          ]),
        ),
        // CreativeWork, not Event: the archive knows the year only, and Google
        // requires Event.startDate at full YYYY-MM-DD precision. Emitting a
        // made-up month and day to satisfy the validator would state a date the
        // source does not support, so the battle is described as a work with a
        // reduced-precision `temporalCoverage` instead.
        jsonLdScript({
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: `Battle of ${loaderData.name}`,
          url: absoluteUrl(`/battles/${params.battleId}`),
          description,
          ...(displayYear !== null && isoTemporalCoverage(displayYear)
            ? { temporalCoverage: isoTemporalCoverage(displayYear) }
            : {}),
          spatialCoverage: {
            '@type': 'Place',
            ...(loaderData.country
              ? {
                  name: loaderData.country.name,
                  address: {
                    '@type': 'PostalAddress',
                    addressCountry: loaderData.country.name,
                  },
                }
              : {}),
            geo: {
              '@type': 'GeoCoordinates',
              latitude: loaderData.latitude,
              longitude: loaderData.longitude,
            },
          },
        }),
      ],
    }
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center">
      <h1 className="font-serif text-4xl">Entry not found</h1>
      <Link
        to="/battles"
        className="font-mono text-xs uppercase tracking-[0.2em] underline mt-6 inline-block"
      >
        Back to battles
      </Link>
    </div>
  ),
  component: BattleDetail,
})

function BattleDetail() {
  const battle = Route.useLoaderData()

  // Guarded values: year hidden/corrected against the war's timespan,
  // summary withheld when it reads as raw model output.
  const displayYear = battleDisplayYear(battle.year, battle.warSpan)
  const summary = usableSummary(battle.summary)
  const scale = scaleLabel(battle.scale)

  const relatedQuery = useQuery({
    ...listAllBattlesQueryOptions({
      warId: battle.war?.id ?? 0,
      page: 1,
      pageSize: 24,
    }),
    // Warless battles have no related section; skip the fetch entirely.
    enabled: battle.war !== null,
  })

  const related = (relatedQuery.data?.items ?? [])
    .filter((b) => b.id !== battle.id)
    .slice(0, RELATED_COUNT)

  const mapUrl = `https://www.openstreetmap.org/?mlat=${battle.latitude}&mlon=${battle.longitude}#map=9/${battle.latitude}/${battle.longitude}`
  // Embeddable slippy map centred on the battle; ~0.6°/0.4° of context.
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${battle.longitude - 0.6}%2C${battle.latitude - 0.4}%2C${battle.longitude + 0.6}%2C${battle.latitude + 0.4}&layer=mapnik&marker=${battle.latitude}%2C${battle.longitude}`

  return (
    <article className="mx-auto max-w-6xl px-6 py-12">
      <Link
        to="/battles"
        className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground hover:underline"
      >
        ← Battles
      </Link>

      <header className="mt-6 border-b border-foreground pb-10">
        <div className="flex items-center gap-3 mb-6">
          {displayYear !== null && (
            <div className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatYear(displayYear)}
            </div>
          )}
          {battle.massacre && (
            <span className="px-2 py-0.5 bg-destructive/10 text-destructive text-xs rounded-sm border border-destructive/30 font-mono uppercase tracking-widest">
              Massacre
            </span>
          )}
          {battle.theatres && battle.theatres.length > 0 && (
            <div className="flex items-center gap-1.5">
              {battle.theatres.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 bg-accent/10 text-foreground text-xs rounded-sm border border-border font-mono uppercase tracking-wider"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <h1 className="font-serif text-5xl md:text-6xl leading-none">
          Battle of {battle.name}
        </h1>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          {battle.country && (
            <span className="font-serif">{battle.country.name}</span>
          )}
          {battle.country && battle.war && <span>•</span>}
          {battle.war && (
            <Link
              to="/wars/$warId"
              params={{
                warId: warSegment(battle.war.id, battle.war.name),
              }}
              className="hover:text-foreground underline underline-offset-4 decoration-1 transition-colors"
            >
              {battle.war.name}
            </Link>
          )}
          {scale && (
            <>
              {(battle.country || battle.war) && <span>•</span>}
              <span className="font-mono text-xs uppercase tracking-[0.15em]">
                {scale}
              </span>
            </>
          )}
        </div>

        {(battle.winner || battle.loser) && (
          <div className="mt-8 p-5 bg-muted/30 rounded-sm border border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-8">
                {battle.winner && (
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground block mb-1">
                      Victor
                    </span>
                    <span className="font-serif text-xl">
                      {battle.winner.name}
                    </span>
                  </div>
                )}
                {battle.winner && battle.loser && (
                  <span className="text-muted-foreground">vs</span>
                )}
                {battle.loser && (
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground block mb-1">
                      Defeated
                    </span>
                    <span className="font-serif text-xl">
                      {battle.loser.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <PageGrid>
        {/* Overview — generated summary (guard may withhold it), with casualty estimates */}
        {(summary || battle.casualties) && (
          <section className="py-8 border-b border-border">
            {summary && (
              <>
                <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-4">
                  Overview
                </h2>
                <p className="font-serif text-lg leading-relaxed text-foreground/90 max-w-3xl">
                  {summary}
                </p>
              </>
            )}

            {battle.casualties &&
              (battle.casualties.winnerStrength != null ||
                battle.casualties.loserStrength != null ||
                battle.casualties.winnerCasualties != null ||
                battle.casualties.loserCasualties != null) && (
                <div className="mt-8 max-w-md">
                  <div className="grid grid-cols-[5.5rem_1fr_1fr] gap-x-6 gap-y-2 text-sm">
                    <span />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Victor
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Defeated
                    </span>

                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground self-center">
                      Strength
                    </span>
                    <span className="font-serif tabular-nums">
                      {fmt(battle.casualties.winnerStrength)}
                    </span>
                    <span className="font-serif tabular-nums">
                      {fmt(battle.casualties.loserStrength)}
                    </span>

                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground self-center">
                      Casualties
                    </span>
                    <span className="font-serif tabular-nums">
                      {fmt(battle.casualties.winnerCasualties)}
                    </span>
                    <span className="font-serif tabular-nums">
                      {fmt(battle.casualties.loserCasualties)}
                    </span>
                  </div>
                  <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Figures AI-estimated · confidence:{' '}
                    {battle.casualties.confidence}
                  </div>
                </div>
              )}
          </section>
        )}

        {/* Coordinates — embedded map, with the plain link as fallback */}
        <section className="py-8 border-b border-border">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Coordinates
          </div>
          <div className="mt-3 border border-border rounded-sm overflow-hidden">
            <iframe
              src={mapEmbedUrl}
              title={`Map centred on the Battle of ${battle.name}`}
              loading="lazy"
              className="block w-full aspect-[16/7] bg-muted"
            />
          </div>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 font-serif text-lg underline decoration-1 underline-offset-4 hover:decoration-foreground"
            aria-label={`View Battle of ${battle.name} on OpenStreetMap`}
          >
            {formatLatitude(battle.latitude, 4)},{' '}
            {formatLongitude(battle.longitude, 4)}
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </section>

        {/* Participants */}
        {battle.participants.length > 0 && (
          <section className="py-8 border-b border-border">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-4">
              Participants ({battle.participants.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {battle.participants.map((p) => (
                <span
                  key={p.id}
                  className="px-3 py-1 bg-background text-foreground text-sm rounded-sm border border-border"
                >
                  {tidyName(p.name)}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Related battles from the same war */}
        {battle.war && related.length > 0 && (
          <section className="py-8">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-4">
              More from {battle.war.name}
            </h2>
            <ul className="divide-y divide-border border-y border-border">
              {related.map((b) => {
                const relYear = battleDisplayYear(b.year, battle.warSpan)
                return (
                  <li key={b.id}>
                    <Link
                      to="/battles/$battleId"
                      params={{ battleId: String(b.id) }}
                      className="flex items-baseline justify-between gap-4 py-3 hover:bg-accent/5 transition-colors group"
                    >
                      <span className="font-serif text-lg group-hover:underline underline-offset-4 decoration-1">
                        {b.name}
                      </span>
                      {relYear !== null && (
                        <span className="font-mono text-xs tabular-nums text-foreground/70 shrink-0">
                          {formatYear(relYear)}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
            <Link
              to="/wars/$warId"
              params={{
                warId: warSegment(battle.war.id, battle.war.name),
              }}
              className="inline-block mt-4 font-mono text-xs uppercase tracking-[0.2em] underline underline-offset-4 decoration-1"
            >
              View all battles →
            </Link>
          </section>
        )}
      </PageGrid>
    </article>
  )
}
