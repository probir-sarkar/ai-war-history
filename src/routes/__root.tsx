import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'

import { Navigation } from '../components/navigation'
import { Footer } from '../components/footer'
import { BrokenColumnArt } from '../components/art'
import { jsonLdScript, websiteJsonLd } from '../lib/jsonld'
import { THEME_INIT_SCRIPT } from '../lib/theme'
import { absoluteUrl } from '../lib/site'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'

interface MyRouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'War History Archive',
      },
      {
        name: 'description',
        content: 'A chronological record of armed conflict throughout history.',
      },
      { property: 'og:site_name', content: 'War History Archive' },
      { property: 'og:image', content: absoluteUrl('/og-image.jpg') },
      { property: 'og:image:width', content: '1730' },
      { property: 'og:image:height', content: '909' },
      {
        property: 'og:image:alt',
        content:
          'War History Archive — a record of conflict, from antiquity to now',
      },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:image', content: absoluteUrl('/og-image.jpg') },
      {
        // Lets the browser render its own UI (form controls, scrollbars)
        // for the right scheme before CSS loads — see web.dev/articles/color-scheme.
        name: 'color-scheme',
        content: 'light dark',
      },
      {
        // Managed by src/lib/theme.ts — the init script and the toggle keep
        // it in sync with the applied theme.
        name: 'theme-color',
        content: '#fbfbf9',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    ],
    scripts: [jsonLdScript(websiteJsonLd())],
  }),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        404
      </div>
      <BrokenColumnArt className="mx-auto h-24 text-muted-foreground/40" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">
        Page not found
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        The record you are looking for is not in the archive.
      </p>
      <div className="mt-8 flex items-center justify-center gap-6 text-sm">
        <Link
          to="/"
          className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Wars index
        </Link>
        <Link
          to="/battles"
          className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Battles index
        </Link>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-3xl px-6 py-24 text-center">
      <div className="text-xs font-medium uppercase tracking-wider text-destructive">
        Error
      </div>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Something went wrong
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : String(error)}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-8 rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted"
      >
        Reload
      </button>
    </div>
  ),
})

function RootDocument() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Sets the `.dark` class before first paint; React never re-runs
            inline head scripts, which is exactly what we want. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-background">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:border focus:border-border focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
        >
          Skip to content
        </a>
        <Navigation />
        <main id="main-content">
          <Outlet />
        </main>
        <Footer />
        <Scripts />
      </body>
    </html>
  )
}
