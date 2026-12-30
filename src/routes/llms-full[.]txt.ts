import '#/polyfill'

import { createFileRoute } from '@tanstack/react-router'
import { getDb } from '#/db/index.ts'
import { battles, wars } from '#/db/schema.ts'
import { eq } from 'drizzle-orm'
import { formatYear } from '#/lib/format.ts'
import { scaleLabel, usableSummary } from '#/lib/quality.ts'
import { warSegment } from '#/lib/slug.ts'
import { cachedResponse } from '#/lib/cached-response.ts'
import { SITE_URL } from '#/lib/site.ts'

async function buildLlmsFullTxt(): Promise<Response> {
  const db = getDb()

  const [warRows, battleRows] = await Promise.all([
    db
      .select({ id: wars.id, name: wars.name, summary: wars.summary })
      .from(wars)
      .orderBy(wars.id),
    db
      .select({
        id: battles.id,
        name: battles.name,
        year: battles.year,
        scale: battles.scale,
        summary: battles.summary,
        warName: wars.name,
        warId: wars.id,
      })
      .from(battles)
      .leftJoin(wars, eq(battles.warId, wars.id))
      .orderBy(battles.year, battles.id),
  ])

  const warLines = warRows.map((w) => {
    const summary = usableSummary(w.summary)
    return `- [${w.name}](${SITE_URL}/wars/${warSegment(w.id, w.name)})${summary ? ` — ${summary}` : ''}`
  })

  const battleLines = battleRows.map((b) => {
    const scale = scaleLabel(b.scale)
    const war =
      b.warId !== null && b.warName
        ? `, part of [${b.warName}](${SITE_URL}/wars/${warSegment(b.warId, b.warName)})`
        : ''
    const meta = `${war}${scale ? `; scale: ${scale.toLowerCase()}` : ''}`
    const summary = usableSummary(b.summary)
    return [
      `- [Battle of ${b.name} (${formatYear(b.year)})](${SITE_URL}/battles/${b.id})${meta}`,
      ...(summary ? [`  ${summary}`] : []),
    ].join('\n')
  })

  const body = `# War History Archive — full corpus

> ${warRows.length} wars and ${battleRows.length} battles, listed in full below with generated overviews. Battle names are rendered as "Battle of <name>"; years are AD unless suffixed BC. Each line links to the page with that entry's structured data (coordinates, participants, outcome, parent war).

Compact index: ${SITE_URL}/llms.txt — URL index: ${SITE_URL}/sitemap.xml

## Wars

${warLines.join('\n')}

## Battles

${battleLines.join('\n')}
`

  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
    },
  })
}

async function handle(ctx: { request: Request }) {
  return cachedResponse(ctx.request, buildLlmsFullTxt)
}

export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: handle,
      HEAD: handle,
    },
  },
})
