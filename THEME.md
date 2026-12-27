# War History Archive — Theme Guide

Design system as of 2026-12-27: a modern-minimal look (Inter, neutral palette,
soft rounded surfaces) with light and dark themes driven by `prefers-color-scheme`.
Single source of truth: `src/styles.css`. Shared components: `src/components/`.

## Tokens (`src/styles.css`)

- **Palette**: shadcn-style semantic tokens in oklch under `:root`
  (`--background`, `--card`, `--muted`, `--muted-foreground`, `--border`,
  `--accent`, `--success`, `--destructive`, …). Neutral warm-gray scale;
  amber `--accent` used sparingly (timeline bars, selection, year load bars).
- **Dark mode**: class-driven — `.dark` on `<html>` swaps the tokens, and
  `@custom-variant dark (&:where(.dark, .dark *))` backs `dark:` utilities.
  `src/lib/theme.ts` stores the choice (`light`/`dark`/`system` in
  localStorage; default `system`), `THEME_INIT_SCRIPT` runs in the head
  before first paint, and the `ThemeToggle` in the nav cycles the three
  states. The toggle re-syncs on OS scheme flips and on `storage` events
  (theme changes propagate across open tabs), switches animate via the
  View Transitions API when supported and `prefers-reduced-motion` allows,
  and the single `theme-color` meta updates in lockstep. A
  `<meta name="color-scheme" content="light dark">` hints the browser's
  own rendering before CSS loads.
- **Fonts**: `--font-sans` is `'Inter Variable'` (via `@fontsource-variable/inter`)
  and the only UI face; `html { @apply font-sans antialiased }`. `--font-serif`
  aliases sans, `--font-mono` is a bare ui-monospace stack kept for emergencies.
- **Radius**: `--radius: 0.625rem` drives the `rounded-*` scale. Cards use
  `rounded-xl`, chips/buttons `rounded-md`.

## Rules

1. **One chip recipe** — `Badge` (`src/components/badge.tsx`, variants
   `muted`/`outline`/`success`/`destructive`). Never hand-roll a pill.
2. **One battle-list recipe** — `BattleCard` (`src/components/battle-card.tsx`).
   Used on the war page, battles index, and year page. Whole card is a
   stretched link; inner war/year links layer above it (`pointer-events-auto`).
   No coordinates in lists — coordinates live on the battle detail page.
3. **One H1 scale** — `PageHeader` (`src/components/page-header.tsx`):
   `text-3xl md:text-4xl font-semibold tracking-tight`, optional kicker
   ("Index II") and lede. Detail pages compose the same classes with a
   back-link instead of the kicker.
4. **Muted text** is always `text-muted-foreground` (never
   `text-foreground/NN`). Numbers are `tabular-nums`.
5. **Lists** sit in `rounded-xl border border-border bg-card` containers with
   `divide-y`; row hover is `hover:bg-muted/40`. Interactive rows get
   `focus-visible:outline-ring`.
6. **Section labels** use `Label` from `badge.tsx`
   (`text-xs uppercase tracking-wider text-muted-foreground`).
7. **Icons** are `lucide-react`, `h-4 w-4`, never decorative noise — outcome
   and massacre markers only.
8. **Layout**: `max-w-6xl px-6` page container; content + rail via `PageGrid`
   (`xl:grid-cols-[1fr_16rem]`); sections `py-8 border-b border-border`.

## History

Pre-2026-12-27 the site was an editorial design (Fraunces Variable serif,
cream paper `oklch(0.98 0.01 85)`, monospace default UI font, squared borders).
This doc previously described that system with RGB-triplet tokens — fully
replaced by the current one.
