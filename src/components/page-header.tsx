import type { ReactNode } from 'react'

/**
 * Standard page header: optional kicker ("Index II"), h1, optional lede.
 * The single H1 scale on the site — pages pass no heading classes.
 */
export function PageHeader({
  kicker,
  title,
  lede,
  children,
}: {
  kicker?: string
  title: ReactNode
  lede?: ReactNode
  /** Extra meta line rendered under the lede (e.g. a war's date span). */
  children?: ReactNode
}) {
  return (
    <header className="border-b border-border pb-8">
      {kicker && (
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {kicker}
        </div>
      )}
      <h1
        className={`text-3xl font-semibold tracking-tight md:text-4xl ${kicker ? 'mt-2' : ''}`}
      >
        {title}
      </h1>
      {lede && (
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {lede}
        </p>
      )}
      {children}
    </header>
  )
}
