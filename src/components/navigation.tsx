import { Link } from '@tanstack/react-router'
import { ThemeToggle } from '#/components/theme-toggle.tsx'

const navLinkClass =
  'text-sm text-muted-foreground transition-colors hover:text-foreground'

const navActiveClass = 'text-sm font-medium text-foreground'

export function Navigation() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-6 py-3.5">
        <div className="flex items-center justify-between">
          {/* Logo/Home link */}
          <Link
            to="/"
            className="text-base font-semibold tracking-tight text-foreground transition-colors hover:text-accent-foreground"
          >
            War History Archive
          </Link>

          <div className="flex items-center gap-5">
            <div className="flex items-center gap-5">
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
              className="h-4 w-px bg-border"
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
