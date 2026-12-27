/**
 * Theme selection: `light` | `dark` | `system`, stored in localStorage and
 * applied as a `.dark` class on `<html>` (see `src/styles.css`). `system`
 * tracks `prefers-color-scheme`; the inline `THEME_INIT_SCRIPT` runs in the
 * document head so the class is set before first paint (no flash).
 */

export type Theme = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme'

/** Mobile browser chrome color, kept in sync with the applied theme. */
const THEME_COLORS = { light: '#fbfbf9', dark: '#1c1b19' } as const

export function getStoredTheme(): Theme {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

function applyResolved(resolved: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', resolved === 'dark')
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[resolved])
}

/**
 * Applies a resolved theme, animating the swap when the View Transitions API
 * is available and the user hasn't asked for reduced motion (otherwise the
 * switch is instant — same as older browsers).
 */
function applyResolvedAnimated(resolved: 'light' | 'dark') {
  const doc = document as Document & {
    startViewTransition?: (update: () => void) => unknown
  }
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  if (doc.startViewTransition && !reduceMotion) {
    doc.startViewTransition(() => applyResolved(resolved))
  } else {
    applyResolved(resolved)
  }
}

let media: MediaQueryList | null = null
function systemMedia(): MediaQueryList {
  media ??= window.matchMedia('(prefers-color-scheme: dark)')
  return media
}

/** Persists the choice and applies it to the document immediately. */
export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Private mode etc. — the choice just won't survive reloads.
  }
  applyTheme(theme)
}

/** Applies a theme without persisting it (used by the change watchers). */
export function applyTheme(theme: Theme) {
  const resolved =
    theme === 'system' ? (systemMedia().matches ? 'dark' : 'light') : theme
  applyResolvedAnimated(resolved)
}

/** Toggle order: light → dark → system → light. */
export const NEXT_THEME: Record<Theme, Theme> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
}

/**
 * Notifies when the effective theme may have changed from outside this
 * tab's toggle: the OS scheme flipped, or another tab wrote a new choice
 * (the `storage` event only fires in tabs other than the writer). Returns
 * a cleanup fn; only meaningful in effects.
 */
export function watchTheme(onChange: (theme: Theme) => void): () => void {
  const notify = () => onChange(getStoredTheme())
  systemMedia().addEventListener('change', notify)
  window.addEventListener('storage', notify)
  return () => {
    systemMedia().removeEventListener('change', notify)
    window.removeEventListener('storage', notify)
  }
}

/** Inline head script: resolves the stored theme before first paint. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark')t='system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var e=document.documentElement;e.classList.toggle('dark',d);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#1c1b19':'#fbfbf9')}catch(e){}})()`
