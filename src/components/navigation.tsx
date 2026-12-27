import { Link } from '@tanstack/react-router'
import { LogoMark } from '#/components/logo.tsx'
import { ThemeToggle } from '#/components/theme-toggle.tsx'

const navLinkClass =
  'text-sm text-muted-foreground transition-colors hover:text-foreground'

const navActiveClass = 'text-sm font-medium text-foreground'

export function Navigation() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="flex items-center justify-between gap-3">
          {/* Logo/Home link */}
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 text-base font-semibold tracking-tight text-foreground transition-colors hover:text-accent-foreground"
          >
            <LogoMark className="h-6 w-6 shrink-0" />
            <span className="truncate">
              War History{' '}
              <span className="hidden min-[420px]:inline">Archive</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-4 sm:gap-5">
            <div className="flex items-center gap-4 sm:gap-5">
              <Link
                to="/"
                activeOptions={{ exact: true }}
                className={navLinkClass}
                activeProps={{ className: navActiveClass }}
              >
                Wars
              </Link>
              <Link
                to="/battles"
                className={navLinkClass}
                activeProps={{ className: navActiveClass }}
              >
                Battles
              </Link>
              <Link
                to="/years"
                className={navLinkClass}
                activeProps={{ className: navActiveClass }}
              >
                Years
              </Link>
            </div>
            <div
              className="hidden h-4 w-px bg-border sm:block"
              role="presentation"
              aria-hidden="true"
            />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </nav>
  )
}
