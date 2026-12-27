import type { ReactNode } from 'react'
import { Label } from '#/components/badge.tsx'

interface OtherSite {
  name: string
  url: string
  domain: string
  blurb: string
}

/**
 * Sibling projects. Every entry here must be a live site — check the URL
 * before adding one; a dead card is worse than no card.
 */
const OTHER_SITES: OtherSite[] = [
  {
    name: 'Quiz Zone',
    url: 'https://quizzy.probir.dev',
    domain: 'quizzy.probir.dev',
    blurb: 'Quizzes across history, science, and general knowledge.',
  },
  {
    name: 'BrowserStay',
    url: 'https://browserstay.com',
    domain: 'browserstay.com',
    blurb:
      'PDF and image tools that run in your browser — files never leave it.',
  },
  {
    name: 'After AI',
    url: 'https://after-ai.browserstay.com',
    domain: 'after-ai.browserstay.com',
    blurb: 'Which jobs automation exposes, which survive, and which are new.',
  },
  {
    name: 'Little Thinker',
    url: 'https://little-thinker.browserstay.com',
    domain: 'little-thinker.browserstay.com',
    blurb: 'Philosophy for children: one big question at a time.',
  },
]

/** Referral tag so the sibling sites can tell where the click came from. */
const UTM_SOURCE = 'war-history'
const UTM_MEDIUM = 'referral'

function trackedUrl(url: string) {
  const tagged = new URL(url)
  tagged.searchParams.set('utm_source', UTM_SOURCE)
  tagged.searchParams.set('utm_medium', UTM_MEDIUM)
  tagged.searchParams.set('utm_campaign', 'rail')
  return tagged.toString()
}

/** Sticky right-hand rail of sibling-project cards; stacks under content on small screens. */
function OtherSitesRail() {
  return (
    <aside
      aria-label="Other projects"
      className="rail-scroll border-t border-border pt-8 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto xl:border-t-0 xl:pt-4"
    >
      <Label className="mb-4">Other projects</Label>
      <ul className="flex flex-col gap-3">
        {OTHER_SITES.map((site) => (
          <li key={site.url}>
            <a
              href={trackedUrl(site.url)}
              className="group block rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:bg-muted/50"
            >
              <div className="text-sm font-semibold leading-tight tracking-tight">
                {site.name}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {site.blurb}
              </p>
              <div className="mt-2 text-xs text-muted-foreground/70">
                {site.domain} ↗
              </div>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}

/** Two-column page body: content on the left, other-project cards on the right. */
export function PageGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid items-start gap-14 xl:grid-cols-[minmax(0,1fr)_16rem] xl:gap-16">
      <div className="min-w-0">{children}</div>
      <OtherSitesRail />
    </div>
  )
}
