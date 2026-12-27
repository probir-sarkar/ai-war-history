import { cn } from '#/lib/utils.ts'
import type { ReactNode } from 'react'

type BadgeVariant = 'muted' | 'outline' | 'success' | 'destructive'

const VARIANTS: Record<BadgeVariant, string> = {
  muted: 'bg-muted text-foreground hover:bg-accent/15',
  outline: 'border border-border text-muted-foreground',
  success: 'bg-success/10 text-success',
  destructive: 'bg-destructive/10 text-destructive',
}

/**
 * The one chip recipe. Small rounded label used for combatants, theatres,
 * massacre flags, and counts — nothing else should hand-roll a pill.
 */
export function Badge({
  variant = 'muted',
  className,
  children,
  ...props
}: React.ComponentProps<'span'> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}

/** Uppercase section label above kickers, stats, and lists. */
export function Label({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'text-xs font-medium uppercase tracking-wider text-muted-foreground',
        className,
      )}
    >
      {children}
    </div>
  )
}
