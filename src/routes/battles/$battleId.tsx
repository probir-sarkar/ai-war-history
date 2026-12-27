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
import { Badge, Label } from '#/components/badge.tsx'
import { BrokenColumnArt } from '#/components/art.tsx'
import { PageGrid } from '#/components/other-sites.tsx'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'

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
      <BrokenColumnArt className="mx-auto h-24 text-muted-foreground/40" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">
        Entry not found
      </h1>
      <Link
        to="/battles"
        className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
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
  const hasCasualties =
    battle.casualties &&
    (battle.casualties.winnerStrength != null ||
      battle.casualties.loserStrength != null ||
      battle.casualties.winnerCasualties != null ||
      battle.casualties.loserCasualties != null)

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
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Battles
      </Link>

      <header className="mt-5">
        <div className="flex flex-wrap items-center gap-2">
          {displayYear !== null && (
            <span className="text-sm tabular-nums text-muted-foreground">
              {formatYear(displayYear)}
            </span>
          )}
          {battle.massacre && <Badge variant="destructive">Massacre</Badge>}
          {battle.theatres &&
            battle.theatres.length > 0 &&
            battle.theatres.map((t) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))}
        </div>

        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          Battle of {battle.name}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {battle.country && <span>{battle.country.name}</span>}
          {battle.country && battle.war && <span aria-hidden="true">·</span>}
          {battle.war && (
            <Link
              to="/wars/$warId"
              params={{
                warId: warSegment(battle.war.id, battle.war.name),
              }}
              className="font-medium text-foreground/80 underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              {battle.war.name}
            </Link>
          )}
          {scale && (
            <>
              {(battle.country || battle.war) && (
                <span aria-hidden="true">·</span>
              )}
              <span>{scale}</span>
            </>
          )}
        </div>

        {(battle.winner || battle.loser) && (
          <div
            className={`mt-6 grid gap-px overflow-hidden rounded-xl border border-border bg-border ${battle.winner && battle.loser ? 'sm:grid-cols-2' : ''}`}
          >
            {battle.winner && (
              <div className="bg-card p-4">
                <Label>{battle.loser ? 'Victor' : 'Outcome'}</Label>
                <div
                  className={`mt-1 text-lg font-semibold ${battle.loser ? 'text-success' : 'text-foreground'}`}
                >
                  {battle.winner.name}
                </div>
              </div>
            )}
            {battle.loser && (
              <div className="bg-card p-4">
                <Label>Defeated</Label>
                <div className="mt-1 text-lg font-semibold text-destructive/90">
                  {battle.loser.name}
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <PageGrid>
        {/* Overview — generated summary (guard may withhold it), with casualty estimates */}
        {(summary || hasCasualties) && (
          <section className="border-b border-border py-8">
            {summary && (
              <>
                <Label className="mb-3">Overview</Label>
                <p className="max-w-3xl text-base leading-relaxed">{summary}</p>
              </>
            )}

            {battle.casualties && hasCasualties && (
              <div className="mt-6 max-w-md overflow-hidden rounded-xl border border-border">
                <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-4 border-b border-border bg-muted/40 px-4 py-2.5">
                  <span />
                  <Label>Victor</Label>
                  <Label>Defeated</Label>
                </div>
                <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-4 gap-y-2 px-4 py-3 text-sm">
                  <span className="self-center text-muted-foreground">
                    Strength
                  </span>
                  <Num value={battle.casualties.winnerStrength} />
                  <Num value={battle.casualties.loserStrength} />
                  <span className="self-center text-muted-foreground">
                    Casualties
                  </span>
                  <Num value={battle.casualties.winnerCasualties} />
                  <Num value={battle.casualties.loserCasualties} />
                </div>
                <div className="border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                  Figures AI-estimated · confidence:{' '}
                  {battle.casualties.confidence}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Coordinates — embedded map, with the plain link as fallback */}
        <section className="border-b border-border py-8">
          <Label className="mb-3">Coordinates</Label>
          <div className="overflow-hidden rounded-xl border border-border">
            <iframe
              src={mapEmbedUrl}
              title={`Map centred on the Battle of ${battle.name}`}
              loading="lazy"
              className="block aspect-[16/7] w-full bg-muted"
            />
          </div>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
            aria-label={`View Battle of ${battle.name} on OpenStreetMap`}
          >
            {formatLatitude(battle.latitude, 4)},{' '}
            {formatLongitude(battle.longitude, 4)}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </section>

        {/* Participants */}
        {battle.participants.length > 0 && (
          <section className="border-b border-border py-8">
            <Label className="mb-4">
              Participants ({battle.participants.length})
            </Label>
            <div className="flex flex-wrap gap-2">
              {battle.participants.map((p) => (
                <Badge key={p.id}>{tidyName(p.name)}</Badge>
              ))}
            </div>
          </section>
        )}

        {/* Related battles from the same war */}
        {battle.war && related.length > 0 && (
          <section className="py-8">
            <Label className="mb-4">More from {battle.war.name}</Label>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {related.map((b) => {
                const relYear = battleDisplayYear(b.year, battle.warSpan)
                return (
                  <li key={b.id}>
                    <Link
                      to="/battles/$battleId"
                      params={{ battleId: String(b.id) }}
                      className="flex items-baseline justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted/40"
                    >
                      <span className="text-sm font-medium">{b.name}</span>
                      {relYear !== null && (
                        <span className="text-xs tabular-nums text-muted-foreground">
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
              className="mt-4 inline-block text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              View all battles →
            </Link>
          </section>
        )}
      </PageGrid>
    </article>
  )
}

/** Right-aligned tabular figure; an em dash when the record has none. */
function Num({ value }: { value: number | null }) {
  return (
    <span className="text-right font-medium tabular-nums">{fmt(value)}</span>
  )
}
