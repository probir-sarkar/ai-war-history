import { Link } from '@tanstack/react-router'

/**
 * Site footer: indexes, and the standing disclaimer that summary and
 * casualty text is AI-generated from archival records.
 */
export function Footer() {
  return (
    <footer className="border-t border-border mt-20">
      <div className="max-w-6xl mx-auto px-6 py-12 grid gap-8 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <div className="font-serif text-lg">War History Archive</div>
          <p className="mt-3 max-w-xl font-serif text-sm leading-relaxed text-foreground/60">
            A chronological record of armed conflict, from antiquity to now.
            Battle summaries and casualty figures are AI-generated from archival
            records and peer sources — treat them as approximate.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="flex gap-6 font-mono text-[10px] uppercase tracking-[0.2em] text-foreground/60"
        >
          <Link
            to="/"
            className="hover:text-foreground underline-offset-4 hover:underline decoration-1 transition-colors"
          >
            Wars
          </Link>
          <Link
            to="/battles"
            className="hover:text-foreground underline-offset-4 hover:underline decoration-1 transition-colors"
          >
            Battles
          </Link>
          <Link
            to="/years"
            className="hover:text-foreground underline-offset-4 hover:underline decoration-1 transition-colors"
          >
            Years
          </Link>
        </nav>
      </div>
    </footer>
  )
}
