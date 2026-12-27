import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import {
  applyTheme,
  getStoredTheme,
  NEXT_THEME,
  setTheme,
  watchTheme,
} from '#/lib/theme.ts'
import type { Theme } from '#/lib/theme.ts'

const ICONS: Record<Theme, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
}

const LABELS: Record<Theme, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
}

/**
 * Cycles light → dark → system. Renders the neutral Monitor icon during SSR
 * (the stored choice is unknown on the server); syncs after mount.
 */
export function ThemeToggle() {
  // null = not yet read on the client; keeps SSR and hydration identical.
  const [theme, setThemeState] = useState<Theme | null>(null)

  useEffect(() => {
    setThemeState(getStoredTheme())
    // OS scheme flips and other tabs' toggles must re-sync this tab.
    return watchTheme((t) => {
      setThemeState(t)
      applyTheme(t)
    })
  }, [])

  const current: Theme = theme ?? 'system'
  const Icon = ICONS[current]

  return (
    <button
      type="button"
      onClick={() => {
        const next = NEXT_THEME[current]
        setThemeState(next)
        setTheme(next)
      }}
      aria-label={`Theme: ${LABELS[current]} — switch to ${LABELS[NEXT_THEME[current]]}`}
      title={`Theme: ${LABELS[current]} (click for ${LABELS[NEXT_THEME[current]]})`}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}
