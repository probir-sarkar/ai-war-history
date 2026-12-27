import { Link } from '@tanstack/react-router'
import { LogoMark } from '#/components/logo.tsx'

/**
 * Site footer: indexes, and the standing disclaimer that summary and
 * casualty text is AI-generated from archival records.
 */
export function Footer() {
  return (
    <footer className="mt-20 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark className="h-5 w-5 text-muted-foreground" />
            <div className="text-sm font-semibold tracking-tight">
              War History Archive
            </div>
          </div>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            A chronological record of armed conflict, from antiquity to now.
            Battle summaries and casualty figures are AI-generated from archival
            records and peer sources — treat them as approximate.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="flex gap-6 text-sm text-muted-foreground"
        >
          <Link to="/" className="transition-colors hover:text-foreground">
            Wars
          </Link>
          <Link
            to="/battles"
            className="transition-colors hover:text-foreground"
          >
            Battles
          </Link>
          <Link to="/years" className="transition-colors hover:text-foreground">
            Years
          </Link>
        </nav>
      </div>
    </footer>
  )
}
