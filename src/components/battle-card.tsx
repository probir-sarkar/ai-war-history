import { Link } from '@tanstack/react-router'
import { formatYear } from '#/lib/format.ts'
import { battleDisplayYear, scaleLabel, tidyName } from '#/lib/quality.ts'
import type { YearSpan } from '#/lib/quality.ts'
import { warSegment } from '#/lib/slug.ts'
import { Badge } from '#/components/badge.tsx'
import { Skull } from 'lucide-react'
import type { BattleWithWar } from '#/api/schema.ts'
import type { ReactNode } from 'react'

/**
 * The one battle-row recipe, used on the war page, the year page, and the
 * battles index. Typographic, not chippy: one outcome line, muted meta text,
 * participants as plain comma text. The whole card links to the battle via a
 * stretched link so inner war/year links stay clickable on top of it.
 */
export function BattleCard({
  battle,
  warSpan,
  index,
  showWar = true,
}: {
  battle: BattleWithWar
  /** Parent war's timespan; battle years that contradict it are hidden. */
  warSpan?: YearSpan
  /** Optional 1-based position, rendered as a small ordinal. */
  index?: number
  /** Hide the war link when the row already sits inside that war's page. */
  showWar?: boolean
}) {
  const displayYear = battleDisplayYear(battle.year, warSpan)
  const scale = scaleLabel(battle.scale)
  const participants = battle.participants.slice(0, 3)
  const extra = battle.participants.length - participants.length

  return (
    <article className="group relative rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/40 focus-within:border-foreground/30">
      {/* Stretched link: the whole card is clickable without nesting links. */}
      <Link
        to="/battles/$battleId"
        params={{ battleId: String(battle.id) }}
        className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={`View details for ${battle.name}`}
      />

      <div className="relative pointer-events-none">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-base font-semibold leading-snug">
            {battle.name}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            {battle.massacre && (
              <Badge variant="destructive">
                <Skull className="w-3 h-3" aria-hidden="true" />
                Massacre
              </Badge>
            )}
            {displayYear !== null && (
              <span className="text-sm tabular-nums text-muted-foreground">
                {formatYear(displayYear)}
              </span>
            )}
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
          {showWar && battle.war && (
            <>
              <WarLink battle={battle} />
              <span aria-hidden="true">·</span>
            </>
          )}
          {battle.country && <span>{battle.country.name}</span>}
          {battle.country && battle.theatres && battle.theatres.length > 0 && (
            <span aria-hidden="true">·</span>
          )}
          {battle.theatres && battle.theatres.length > 0 && (
            <span>{battle.theatres.join(', ')}</span>
          )}
          {scale && <span aria-hidden="true">·</span>}
          {scale && <span>{scale}</span>}
        </div>

        <OutcomeLine battle={battle} />

        {battle.participants.length > 0 && (
          <p className="mt-1.5 text-sm text-muted-foreground/80">
            {participants.map((p) => tidyName(p.name)).join(', ')}
            {extra > 0 && <span> +{extra}</span>}
          </p>
        )}
      </div>

      {index !== undefined && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 bottom-3 text-xs tabular-nums text-muted-foreground/50"
        >
          {String(index).padStart(2, '0')}
        </span>
      )}
    </article>
  )
}

/** War name as a real link, layered above the card's stretched link. */
function WarLink({ battle }: { battle: BattleWithWar }) {
  if (!battle.war) return null
  return (
    <Link
      to="/wars/$warId"
      params={{ warId: warSegment(battle.war.id, battle.war.name) }}
      className="pointer-events-auto rounded-sm font-medium text-foreground/80 underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      {battle.war.name}
    </Link>
  )
}

/** `Winner def. Loser` on one line; a lone draw renders as muted text. */
function OutcomeLine({ battle }: { battle: BattleWithWar }): ReactNode {
  const { winner, loser } = battle
  if (!winner && !loser) return null
  if (winner && loser) {
    return (
      <p className="mt-1.5 text-sm">
        <span className="font-medium text-success">{winner.name}</span>{' '}
        <span className="text-muted-foreground">def.</span>{' '}
        <span className="text-destructive/90">{loser.name}</span>
      </p>
    )
  }
  if (winner) {
    // The DB models draws as a winner country literally named "Draw".
    if (winner.name.toLowerCase() === 'draw') {
      return (
        <p className="mt-1.5 text-sm text-muted-foreground">Ended in a draw</p>
      )
    }
    return (
      <p className="mt-1.5 text-sm">
        <span className="font-medium text-success">{winner.name}</span>{' '}
        <span className="text-muted-foreground">victorious</span>
      </p>
    )
  }
  return (
    <p className="mt-1.5 text-sm">
      <span className="text-destructive/90">{loser!.name}</span>{' '}
      <span className="text-muted-foreground">defeated</span>
    </p>
  )
}
